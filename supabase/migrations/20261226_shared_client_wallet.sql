-- Per-client shared credit wallet, ledger, and atomic RPC functions.
-- Review before applying; do NOT run automatically.

BEGIN;

CREATE TABLE IF NOT EXISTS public.client_wallets (
  user_id UUID PRIMARY KEY,
  balance_usd NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (balance_usd >= 0),
  owed_fees_usd NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (owed_fees_usd >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.client_wallets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.client_wallets FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.client_wallet_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  subscription_id UUID NULL REFERENCES public.copy_subscriptions(id) ON DELETE SET NULL,
  entry_type TEXT NOT NULL CHECK (
    entry_type IN ('MIGRATION', 'TOPUP', 'HWM_FEE', 'ADMIN_ADJUST')
  ),
  amount_usd NUMERIC(14, 2) NOT NULL,
  unpaid_amount_usd NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (unpaid_amount_usd >= 0),
  balance_before NUMERIC(14, 2) NOT NULL,
  balance_after NUMERIC(14, 2) NOT NULL,
  owed_before NUMERIC(14, 2) NOT NULL DEFAULT 0,
  owed_after NUMERIC(14, 2) NOT NULL DEFAULT 0,
  reference TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.client_wallet_ledger ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.client_wallet_ledger FROM PUBLIC, anon, authenticated;

-- One-time idempotent migration of existing per-subscription balances.
INSERT INTO public.client_wallets (user_id, balance_usd, owed_fees_usd)
SELECT
  user_id,
  ROUND(SUM(COALESCE(credit_buffer_usd, 0))::numeric, 2),
  0
FROM public.copy_subscriptions
WHERE user_id IS NOT NULL
GROUP BY user_id
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.client_wallet_ledger (
  user_id,
  entry_type,
  amount_usd,
  unpaid_amount_usd,
  balance_before,
  balance_after,
  owed_before,
  owed_after,
  reference
)
SELECT
  user_id,
  'MIGRATION',
  balance_usd,
  0,
  0,
  balance_usd,
  0,
  0,
  'migration:' || user_id::text
FROM public.client_wallets
ON CONFLICT (reference) DO NOTHING;

-- Atomic top-up: applies to owed_fees_usd first, then credits balance_usd.
CREATE OR REPLACE FUNCTION public.apply_wallet_topup(
  p_user_id UUID,
  p_amount NUMERIC,
  p_reference TEXT,
  p_subscription_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wallet public.client_wallets%ROWTYPE;
  v_existing public.client_wallet_ledger%ROWTYPE;
  v_amount NUMERIC(14, 2) := ROUND(p_amount::numeric, 2);
  v_paid_owed NUMERIC(14, 2);
  v_credited NUMERIC(14, 2);
  v_balance_after NUMERIC(14, 2);
  v_owed_after NUMERIC(14, 2);
BEGIN
  IF v_amount <= 0 THEN
    RAISE EXCEPTION 'Top-up amount must be greater than zero.';
  END IF;

  INSERT INTO public.client_wallets (user_id, balance_usd, owed_fees_usd)
  VALUES (p_user_id, 0, 0)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_wallet
  FROM public.client_wallets
  WHERE user_id = p_user_id
  FOR UPDATE;

  SELECT * INTO v_existing
  FROM public.client_wallet_ledger
  WHERE reference = p_reference;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'duplicate', true,
      'balance_before', v_existing.balance_before,
      'balance_after', v_existing.balance_after,
      'owed_before', v_existing.owed_before,
      'owed_after', v_existing.owed_after,
      'paid_owed', 0
    );
  END IF;

  v_paid_owed := LEAST(v_amount, v_wallet.owed_fees_usd);
  v_credited := v_amount - v_paid_owed;
  v_owed_after := v_wallet.owed_fees_usd - v_paid_owed;
  v_balance_after := v_wallet.balance_usd + v_credited;

  UPDATE public.client_wallets
  SET balance_usd = v_balance_after,
      owed_fees_usd = v_owed_after,
      updated_at = now()
  WHERE user_id = p_user_id;

  INSERT INTO public.client_wallet_ledger (
    user_id,
    subscription_id,
    entry_type,
    amount_usd,
    unpaid_amount_usd,
    balance_before,
    balance_after,
    owed_before,
    owed_after,
    reference
  ) VALUES (
    p_user_id,
    p_subscription_id,
    'TOPUP',
    v_credited,
    0,
    v_wallet.balance_usd,
    v_balance_after,
    v_wallet.owed_fees_usd,
    v_owed_after,
    p_reference
  );

  RETURN jsonb_build_object(
    'duplicate', false,
    'balance_before', v_wallet.balance_usd,
    'balance_after', v_balance_after,
    'owed_before', v_wallet.owed_fees_usd,
    'owed_after', v_owed_after,
    'paid_owed', v_paid_owed
  );
END;
$$;

-- Atomic HWM settlement: fee, ledger entry, settlement log, HWM update, and
-- shared 1-hour grace on wallet depletion all succeed or fail together.
CREATE OR REPLACE FUNCTION public.settle_subscription_hwm(
  p_subscription_id UUID,
  p_settlement_date DATE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sub public.copy_subscriptions%ROWTYPE;
  v_wallet public.client_wallets%ROWTYPE;
  v_ref TEXT;
  v_prev_hwm NUMERIC(14, 2);
  v_net_pnl NUMERIC(14, 2);
  v_gain NUMERIC(14, 2);
  v_fee NUMERIC(14, 2);
  v_new_hwm NUMERIC(14, 2);
  v_deducted NUMERIC(14, 2);
  v_unpaid NUMERIC(14, 2);
  v_balance_after NUMERIC(14, 2);
  v_owed_after NUMERIC(14, 2);
  v_paused_count INT := 0;
BEGIN
  v_ref := 'hwm:' || p_subscription_id::text || ':' || p_settlement_date::text;

  SELECT * INTO v_sub
  FROM public.copy_subscriptions
  WHERE id = p_subscription_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('skipped', true, 'reason', 'NOT_FOUND');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.hwm_settlement_logs
    WHERE subscription_id = p_subscription_id
      AND settlement_date = p_settlement_date
  ) OR EXISTS (
    SELECT 1 FROM public.client_wallet_ledger
    WHERE reference = v_ref
  ) THEN
    RETURN jsonb_build_object('skipped', true, 'reason', 'ALREADY_SETTLED');
  END IF;

  INSERT INTO public.client_wallets (user_id, balance_usd, owed_fees_usd)
  VALUES (v_sub.user_id, 0, 0)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_wallet
  FROM public.client_wallets
  WHERE user_id = v_sub.user_id
  FOR UPDATE;

  v_prev_hwm := COALESCE(v_sub.hwm_usd, 0);
  v_net_pnl := COALESCE(v_sub.cumulative_net_pnl_usd, 0);
  v_gain := GREATEST(0, v_net_pnl - v_prev_hwm);

  IF v_gain <= 0 THEN
    v_fee := 0;
    v_new_hwm := v_prev_hwm;
  ELSE
    v_fee := ROUND((v_gain * 0.30)::numeric, 2);
    v_new_hwm := v_net_pnl;
  END IF;

  v_deducted := LEAST(v_fee, v_wallet.balance_usd);
  v_unpaid := v_fee - v_deducted;
  v_balance_after := v_wallet.balance_usd - v_deducted;
  v_owed_after := v_wallet.owed_fees_usd + v_unpaid;

  IF v_fee > 0 THEN
    UPDATE public.client_wallets
    SET balance_usd = v_balance_after,
        owed_fees_usd = v_owed_after,
        updated_at = now()
    WHERE user_id = v_sub.user_id;

    INSERT INTO public.client_wallet_ledger (
      user_id,
      subscription_id,
      entry_type,
      amount_usd,
      unpaid_amount_usd,
      balance_before,
      balance_after,
      owed_before,
      owed_after,
      reference
    ) VALUES (
      v_sub.user_id,
      p_subscription_id,
      'HWM_FEE',
      -v_deducted,
      v_unpaid,
      v_wallet.balance_usd,
      v_balance_after,
      v_wallet.owed_fees_usd,
      v_owed_after,
      v_ref
    );
  END IF;

  INSERT INTO public.hwm_settlement_logs (
    subscription_id,
    settlement_date,
    realized_pnl_delta,
    prev_hwm,
    new_hwm,
    deduction_usd,
    buffer_before,
    buffer_after,
    status_after
  ) VALUES (
    p_subscription_id,
    p_settlement_date,
    ROUND(v_gain::numeric, 2),
    v_prev_hwm,
    v_new_hwm,
    v_fee,
    v_wallet.balance_usd,
    v_balance_after,
    CASE
      WHEN v_fee > 0 AND v_balance_after <= 0 THEN 'PAUSED'
      ELSE v_sub.status
    END
  );

  UPDATE public.copy_subscriptions
  SET hwm_usd = v_new_hwm
  WHERE id = p_subscription_id;

  -- Start the 1-hour grace ONLY when the shared wallet goes from above $0 to $0.
  IF v_fee > 0 AND v_wallet.balance_usd > 0 AND v_balance_after <= 0 THEN
    UPDATE public.copy_subscriptions
    SET status = 'PAUSED',
        pause_reason = 'BUFFER_DEPLETED',
        paused_by = 'SYSTEM',
        paused_at = now(),
        grace_started_at = now()
    WHERE user_id = v_sub.user_id
      AND status = 'ACTIVE'
      AND COALESCE(verification_status, 'PENDING_VERIFICATION') = 'APPROVED'
      AND COALESCE(pause_reason, 'NONE') NOT IN (
        'CLIENT_PAUSED',
        'ADMIN_HOLD',
        'BILLING_HOLD'
      );

    GET DIAGNOSTICS v_paused_count = ROW_COUNT;
  END IF;

  RETURN jsonb_build_object(
    'skipped', false,
    'fee_usd', v_fee,
    'deducted_usd', v_deducted,
    'unpaid_usd', v_unpaid,
    'balance_after', v_balance_after,
    'owed_after', v_owed_after,
    'paused_for_buffer', v_paused_count
  );
END;
$$;

-- Atomic admin credit adjustment (ADMIN_ADJUST ledger entry).
-- Positive deltas pay owed_fees_usd first, then credit balance_usd.
-- Negative deltas deduct from balance_usd (clamped at 0).
CREATE OR REPLACE FUNCTION public.apply_wallet_admin_adjust(
  p_user_id UUID,
  p_delta NUMERIC,
  p_reference TEXT,
  p_subscription_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wallet public.client_wallets%ROWTYPE;
  v_existing public.client_wallet_ledger%ROWTYPE;
  v_delta NUMERIC(14, 2) := ROUND(p_delta::numeric, 2);
  v_paid_owed NUMERIC(14, 2) := 0;
  v_amount NUMERIC(14, 2) := 0;
  v_balance_after NUMERIC(14, 2);
  v_owed_after NUMERIC(14, 2);
BEGIN
  IF v_delta = 0 THEN
    RAISE EXCEPTION 'Adjustment delta must not be zero.';
  END IF;

  INSERT INTO public.client_wallets (user_id, balance_usd, owed_fees_usd)
  VALUES (p_user_id, 0, 0)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_wallet
  FROM public.client_wallets
  WHERE user_id = p_user_id
  FOR UPDATE;

  SELECT * INTO v_existing
  FROM public.client_wallet_ledger
  WHERE reference = p_reference;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'duplicate', true,
      'balance_before', v_existing.balance_before,
      'balance_after', v_existing.balance_after,
      'owed_before', v_existing.owed_before,
      'owed_after', v_existing.owed_after,
      'paid_owed', 0
    );
  END IF;

  IF v_delta > 0 THEN
    v_paid_owed := LEAST(v_delta, v_wallet.owed_fees_usd);
    v_amount := v_delta - v_paid_owed;
    v_owed_after := v_wallet.owed_fees_usd - v_paid_owed;
    v_balance_after := v_wallet.balance_usd + v_amount;
  ELSE
    v_amount := -LEAST(ABS(v_delta), v_wallet.balance_usd);
    v_owed_after := v_wallet.owed_fees_usd;
    v_balance_after := v_wallet.balance_usd + v_amount;
  END IF;

  UPDATE public.client_wallets
  SET balance_usd = v_balance_after,
      owed_fees_usd = v_owed_after,
      updated_at = now()
  WHERE user_id = p_user_id;

  INSERT INTO public.client_wallet_ledger (
    user_id,
    subscription_id,
    entry_type,
    amount_usd,
    unpaid_amount_usd,
    balance_before,
    balance_after,
    owed_before,
    owed_after,
    reference
  ) VALUES (
    p_user_id,
    p_subscription_id,
    'ADMIN_ADJUST',
    v_amount,
    0,
    v_wallet.balance_usd,
    v_balance_after,
    v_wallet.owed_fees_usd,
    v_owed_after,
    p_reference
  );

  RETURN jsonb_build_object(
    'duplicate', false,
    'balance_before', v_wallet.balance_usd,
    'balance_after', v_balance_after,
    'owed_before', v_wallet.owed_fees_usd,
    'owed_after', v_owed_after,
    'paid_owed', v_paid_owed
  );
END;
$$;

-- Updated payment approval function: routes BUFFER_TOPUP through the shared
-- client wallet (apply_wallet_topup) using the exact same 'topup:<ref>' format
-- as applyBufferTopup.ts. Never writes credit_buffer_usd.
-- License purchase approval is kept unchanged.
CREATE OR REPLACE FUNCTION public.approve_payment(
  p_reference text,
  p_approved_by uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_payment public.payments%ROWTYPE;
  v_sub public.copy_subscriptions%ROWTYPE;
  v_metadata jsonb;
  v_product_id_text text;
  v_product_id uuid;
  v_bound_account text;
  v_raw_type text;
  v_license_type text;
  v_expires_at timestamptz;
  v_raw_hex text;
  v_license_key text;
  v_license_row record;
  v_applied_refs text[];
  v_wallet_res jsonb;
  v_balance_after numeric(14, 2);
  v_owed_after numeric(14, 2);
  v_highest_single_min numeric(14, 2) := 20;
  v_cleared_count integer := 0;
  v_hold_cleared boolean := false;
BEGIN
  IF p_reference IS NULL OR btrim(p_reference) = '' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 400,
      'error', 'Payment reference is required.'
    );
  END IF;

  -- Lock the payment row to prevent concurrent double-approval
  SELECT *
    INTO v_payment
    FROM public.payments
   WHERE reference = p_reference
   FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 404,
      'error', 'Payment record not found.'
    );
  END IF;

  -- Prevents re-crediting payments approved before or after this migration.
  IF v_payment.status = 'APPROVED' THEN
    RETURN jsonb_build_object(
      'ok', true,
      'duplicate', true,
      'reference', v_payment.reference,
      'status', 'APPROVED'
    );
  END IF;

  IF v_payment.status <> 'PENDING' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 409,
      'error', format('Cannot approve payment in status ''%s''.', v_payment.status)
    );
  END IF;

  IF v_payment.payment_type = 'LICENSE_PURCHASE' THEN
    IF v_payment.user_id IS NULL THEN
      RETURN jsonb_build_object(
        'ok', false,
        'status', 400,
        'error', 'License payment is missing user_id.'
      );
    END IF;

    v_metadata := COALESCE(v_payment.metadata, '{}'::jsonb);
    v_product_id_text := btrim(COALESCE(v_metadata->>'product_id', ''));
    IF v_product_id_text = '' THEN
      RETURN jsonb_build_object(
        'ok', false,
        'status', 400,
        'error', 'License payment is missing metadata.product_id.'
      );
    END IF;

    BEGIN
      v_product_id := v_product_id_text::uuid;
    EXCEPTION WHEN invalid_text_representation THEN
      RETURN jsonb_build_object(
        'ok', false,
        'status', 400,
        'error', 'License payment has an invalid metadata.product_id UUID.'
      );
    END;

    v_bound_account := NULLIF(btrim(COALESCE(v_metadata->>'bound_account_number', '')), '');
    v_raw_type := upper(btrim(COALESCE(
      NULLIF(v_metadata->>'license_tier', ''),
      NULLIF(v_metadata->>'license_type', ''),
      'PURCHASE'
    )));
    v_license_type := CASE
      WHEN v_raw_type IN ('RENT', 'RENTAL', 'MONTHLY') THEN 'RENT'
      ELSE 'PURCHASE'
    END;
    v_expires_at := CASE
      WHEN v_license_type = 'RENT' THEN now() + interval '30 days'
      ELSE NULL
    END;

    v_raw_hex := upper(replace(gen_random_uuid()::text, '-', ''));
    v_license_key := 'FT-' || substr(v_raw_hex, 1, 4) || '-' || substr(v_raw_hex, 5, 4) || '-' || substr(v_raw_hex, 9, 4);

    -- Insert once per paystack_reference; never overwrite an existing license key
    INSERT INTO public.licenses (
      license_key,
      product_id,
      user_id,
      access_type,
      status,
      bound_account_number,
      expires_at,
      paystack_reference,
      amount_paid_ngn
    )
    VALUES (
      v_license_key,
      v_product_id,
      v_payment.user_id,
      v_license_type,
      'ACTIVE',
      v_bound_account,
      v_expires_at,
      v_payment.reference,
      CASE
        WHEN v_payment.amount_ngn IS NOT NULL THEN round(v_payment.amount_ngn)::integer
        ELSE NULL
      END
    )
    ON CONFLICT (paystack_reference) DO NOTHING;

    SELECT license_key, status, access_type, bound_account_number, expires_at
      INTO v_license_row
      FROM public.licenses
     WHERE paystack_reference = v_payment.reference;

    UPDATE public.payments
       SET status = 'APPROVED',
           approved_at = now(),
           approved_by = p_approved_by
     WHERE reference = v_payment.reference;

    RETURN jsonb_build_object(
      'ok', true,
      'payment_type', 'LICENSE_PURCHASE',
      'reference', v_payment.reference,
      'status', 'APPROVED',
      'license', jsonb_build_object(
        'license_key', v_license_row.license_key,
        'status', v_license_row.status,
        'access_type', v_license_row.access_type,
        'bound_account_number', v_license_row.bound_account_number,
        'expires_at', v_license_row.expires_at
      )
    );
  END IF;

  IF v_payment.payment_type <> 'BUFFER_TOPUP' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 400,
      'error', format('Unsupported payment_type ''%s''.', v_payment.payment_type)
    );
  END IF;

  IF v_payment.subscription_id IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 400,
      'error', 'Missing subscription_id for buffer top-up.'
    );
  END IF;

  IF v_payment.amount_usd IS NULL OR v_payment.amount_usd <= 0 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 400,
      'error', 'Invalid amount_usd for buffer top-up (must be > 0).'
    );
  END IF;

  SELECT *
    INTO v_sub
    FROM public.copy_subscriptions
   WHERE id = v_payment.subscription_id
   FOR UPDATE;

  IF NOT FOUND OR v_sub.user_id IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 404,
      'error', 'Subscription not found for buffer top-up.'
    );
  END IF;

  -- Legacy idempotency guard so pre-migration top-ups can never be credited again.
  v_applied_refs := COALESCE(v_sub.applied_topup_refs, '{}'::text[]);
  IF v_sub.last_topup_reference = v_payment.reference
     OR v_payment.reference = ANY(v_applied_refs) THEN
    UPDATE public.payments
       SET status = 'APPROVED',
           approved_at = now(),
           approved_by = p_approved_by
     WHERE reference = v_payment.reference;

    RETURN jsonb_build_object(
      'ok', true,
      'duplicate', true,
      'reference', v_payment.reference,
      'status', 'APPROVED',
      'hold_cleared', false
    );
  END IF;

  -- Credit the shared client wallet in the same transaction using the exact
  -- same reference format ('topup:' || reference) as applyBufferTopup.ts.
  v_wallet_res := public.apply_wallet_topup(
    v_sub.user_id,
    v_payment.amount_usd,
    'topup:' || v_payment.reference,
    v_payment.subscription_id
  );

  v_balance_after := COALESCE((v_wallet_res->>'balance_after')::numeric, 0);
  v_owed_after := COALESCE((v_wallet_res->>'owed_after')::numeric, 0);

  -- Record legacy ref for traceability WITHOUT writing credit_buffer_usd.
  UPDATE public.copy_subscriptions
     SET last_topup_reference = v_payment.reference,
         applied_topup_refs = array_append(v_applied_refs, v_payment.reference)
   WHERE id = v_payment.subscription_id;

  -- Unpause ONLY APPROVED strategies paused for BUFFER_DEPLETED when owed
  -- fees are 0 and wallet balance >= highest single minimum among approved strategies.
  -- NEVER lift BILLING_HOLD, ADMIN_HOLD, or CLIENT_PAUSED.
  IF v_owed_after <= 0 THEN
    SELECT COALESCE(
      MAX(GREATEST(20, CEIL(GREATEST(500, COALESCE(account_balance_usd, 500)) / 500.0) * 20)),
      20
    )
      INTO v_highest_single_min
      FROM public.copy_subscriptions
     WHERE user_id = v_sub.user_id
       AND COALESCE(verification_status, 'PENDING_VERIFICATION') = 'APPROVED'
       AND status IN ('ACTIVE', 'PAUSED');

    IF v_balance_after >= v_highest_single_min THEN
      UPDATE public.copy_subscriptions
         SET status = 'ACTIVE',
             pause_reason = 'NONE',
             paused_by = NULL,
             paused_at = NULL,
             grace_started_at = NULL
       WHERE user_id = v_sub.user_id
         AND COALESCE(verification_status, 'PENDING_VERIFICATION') = 'APPROVED'
         AND status = 'PAUSED'
         AND pause_reason = 'BUFFER_DEPLETED';

      GET DIAGNOSTICS v_cleared_count = ROW_COUNT;
      v_hold_cleared := v_cleared_count > 0;
    END IF;
  END IF;

  UPDATE public.payments
     SET status = 'APPROVED',
         approved_at = now(),
         approved_by = p_approved_by
   WHERE reference = v_payment.reference;

  RETURN jsonb_build_object(
    'ok', true,
    'duplicate', COALESCE((v_wallet_res->>'duplicate')::boolean, false),
    'reference', v_payment.reference,
    'status', 'APPROVED',
    'wallet_balance_usd', v_balance_after,
    'owed_fees_usd', v_owed_after,
    'hold_cleared', v_hold_cleared
  );
END;
$$;

-- Restrict RPC execution strictly to the server service_role.
REVOKE EXECUTE ON FUNCTION public.apply_wallet_topup(UUID, NUMERIC, TEXT, UUID)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_wallet_topup(UUID, NUMERIC, TEXT, UUID)
  TO service_role;

REVOKE EXECUTE ON FUNCTION public.settle_subscription_hwm(UUID, DATE)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.settle_subscription_hwm(UUID, DATE)
  TO service_role;

REVOKE EXECUTE ON FUNCTION public.apply_wallet_admin_adjust(UUID, NUMERIC, TEXT, UUID)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_wallet_admin_adjust(UUID, NUMERIC, TEXT, UUID)
  TO service_role;

REVOKE EXECUTE ON FUNCTION public.approve_payment(text, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.approve_payment(text, uuid)
  TO service_role;

COMMIT;
