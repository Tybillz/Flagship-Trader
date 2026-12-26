BEGIN;

-- Update shared client wallet minimum rule to $10 per $500 of account balance
-- (rounded up, at least $10), using the highest minimum across the client's
-- non-disconnected strategies.

CREATE OR REPLACE FUNCTION public.get_client_min_wallet_usd(p_user_id UUID)
RETURNS NUMERIC(14, 2)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    MAX(
      GREATEST(
        10,
        CEIL(GREATEST(500, COALESCE(NULLIF(account_balance_usd, 0), 500)) / 500.0) * 10
      )
    ),
    10
  )::numeric(14, 2)
  FROM public.copy_subscriptions
  WHERE user_id = p_user_id
    AND status <> 'DISCONNECTED';
$$;

-- Enforce wallet >= min_required AND owed_fees_usd = 0 before any INSERT
-- or UPDATE into ACTIVE (never blocks unfunded CONNECTING/PAUSED inserts and
-- never pauses strategies that are already ACTIVE).
CREATE OR REPLACE FUNCTION public.enforce_wallet_before_active()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_balance NUMERIC(14, 2) := 0;
  v_owed NUMERIC(14, 2) := 0;
  v_min_required NUMERIC(14, 2) := 10;
  v_needed NUMERIC(14, 2) := 0;
  v_entering_active BOOLEAN := FALSE;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_entering_active := (NEW.status = 'ACTIVE');
  ELSE
    v_entering_active := (NEW.status = 'ACTIVE' AND COALESCE(OLD.status, '') <> 'ACTIVE');
  END IF;

  IF v_entering_active THEN
    SELECT COALESCE(balance_usd, 0), COALESCE(owed_fees_usd, 0)
    INTO v_balance, v_owed
    FROM public.client_wallets
    WHERE user_id = NEW.user_id;

    -- SELECT INTO sets variables to NULL when no wallet row exists.
    v_balance := COALESCE(v_balance, 0);
    v_owed := COALESCE(v_owed, 0);

    v_min_required := public.get_client_min_wallet_usd(NEW.user_id);

    IF v_owed > 0 OR v_balance < v_min_required THEN
      v_needed := ROUND(GREATEST(0, v_min_required - v_balance + v_owed)::numeric, 2);
      RAISE EXCEPTION
        'Cannot activate strategy: wallet balance ($%) is below minimum ($%) or owed fees ($%) remain. Top up at least $% to start or resume copying.',
        TO_CHAR(v_balance, 'FM999999990.00'),
        TO_CHAR(v_min_required, 'FM999999990.00'),
        TO_CHAR(v_owed, 'FM999999990.00'),
        TO_CHAR(v_needed, 'FM999999990.00')
        USING ERRCODE = 'P0001';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_wallet_before_active ON public.copy_subscriptions;
CREATE TRIGGER trg_enforce_wallet_before_active
  BEFORE INSERT OR UPDATE OF status ON public.copy_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_wallet_before_active();

REVOKE EXECUTE ON FUNCTION public.get_client_min_wallet_usd(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_client_min_wallet_usd(UUID) TO service_role;

-- Replace approve_payment from 20261226_shared_client_wallet.sql, changing only
-- the minimum check to use public.get_client_min_wallet_usd ($10 per $500).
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
  v_highest_single_min numeric(14, 2) := 10;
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
  -- fees are 0 and wallet balance >= highest minimum across non-disconnected strategies.
  -- NEVER lift BILLING_HOLD, ADMIN_HOLD, or CLIENT_PAUSED.
  IF v_owed_after <= 0 THEN
    v_highest_single_min := public.get_client_min_wallet_usd(v_sub.user_id);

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

REVOKE EXECUTE ON FUNCTION public.approve_payment(text, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.approve_payment(text, uuid)
  TO service_role;

COMMIT;
