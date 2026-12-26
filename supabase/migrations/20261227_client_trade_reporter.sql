BEGIN;

-- Client trade reporter, hashed per-subscription reporter keys,
-- closed copier deals, and draft-first HWM fee approvals.

ALTER TABLE public.copy_subscriptions
  ADD COLUMN IF NOT EXISTS reporter_key_hash TEXT,
  ADD COLUMN IF NOT EXISTS reporter_key_prefix TEXT,
  ADD COLUMN IF NOT EXISTS reporter_key_revoked_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reporter_last_synced_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS uq_copy_subscriptions_reporter_key_hash
  ON public.copy_subscriptions (reporter_key_hash)
  WHERE reporter_key_hash IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.copier_closed_deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES public.copy_subscriptions(id) ON DELETE CASCADE,
  deal_ticket BIGINT NOT NULL,
  position_id BIGINT NOT NULL,
  order_ticket BIGINT,
  symbol TEXT NOT NULL,
  entry_type TEXT NOT NULL,
  volume NUMERIC(18, 4) NOT NULL,
  raw_profit NUMERIC(14, 2) NOT NULL,
  raw_commission NUMERIC(14, 2) NOT NULL,
  raw_swap NUMERIC(14, 2) NOT NULL,
  raw_fee NUMERIC(14, 2) NOT NULL DEFAULT 0,
  raw_open_commission_share NUMERIC(14, 2) NOT NULL DEFAULT 0,
  raw_open_fee_share NUMERIC(14, 2) NOT NULL DEFAULT 0,
  account_currency TEXT NOT NULL CHECK (account_currency IN ('USD', 'USC')),
  net_pnl_usd NUMERIC(14, 2) NOT NULL,
  closed_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (subscription_id, deal_ticket)
);

CREATE INDEX IF NOT EXISTS idx_copier_closed_deals_sub
  ON public.copier_closed_deals (subscription_id, closed_at DESC);

CREATE TABLE IF NOT EXISTS public.hwm_fee_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES public.copy_subscriptions(id) ON DELETE CASCADE,
  settlement_date DATE NOT NULL,
  deal_count INT NOT NULL DEFAULT 0,
  cumulative_net_pnl_usd NUMERIC(14, 2) NOT NULL,
  prev_hwm_usd NUMERIC(14, 2) NOT NULL,
  new_hwm_usd NUMERIC(14, 2) NOT NULL,
  gain_usd NUMERIC(14, 2) NOT NULL,
  fee_usd NUMERIC(14, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'APPROVED', 'REJECTED')),
  reviewed_by UUID,
  reviewed_at TIMESTAMPTZ,
  review_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Allow multiple approved drafts on the same settlement_date (keyed by draft_id instead).
ALTER TABLE public.hwm_settlement_logs
  DROP CONSTRAINT IF EXISTS hwm_settlement_logs_subscription_id_settlement_date_key,
  ADD COLUMN IF NOT EXISTS draft_id UUID;

CREATE UNIQUE INDEX IF NOT EXISTS uq_hwm_settlement_logs_draft_id
  ON public.hwm_settlement_logs (draft_id)
  WHERE draft_id IS NOT NULL;

-- Guarantee no overlapping open drafts per subscription.
CREATE UNIQUE INDEX IF NOT EXISTS uq_hwm_fee_drafts_one_open
  ON public.hwm_fee_drafts (subscription_id)
  WHERE status = 'DRAFT';

ALTER TABLE public.copier_closed_deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hwm_fee_drafts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.copier_closed_deals FROM anon, authenticated;
REVOKE ALL ON public.hwm_fee_drafts FROM anon, authenticated;
GRANT ALL ON public.copier_closed_deals TO service_role;
GRANT ALL ON public.hwm_fee_drafts TO service_role;

-- Create a fee DRAFT only. Never charges client_wallets or updates hwm_usd.
CREATE OR REPLACE FUNCTION public.create_hwm_fee_draft(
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
  v_deal_count INT := 0;
  v_net_pnl NUMERIC(14, 2) := 0;
  v_prev_hwm NUMERIC(14, 2) := 0;
  v_gain NUMERIC(14, 2) := 0;
  v_fee NUMERIC(14, 2) := 0;
  v_draft_id UUID;
BEGIN
  SELECT * INTO v_sub
  FROM public.copy_subscriptions
  WHERE id = p_subscription_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('skipped', true, 'reason', 'NOT_FOUND');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.hwm_fee_drafts
    WHERE subscription_id = p_subscription_id
      AND status = 'DRAFT'
  ) THEN
    RETURN jsonb_build_object('skipped', true, 'reason', 'DRAFT_EXISTS');
  END IF;

  SELECT COUNT(*)::int, COALESCE(SUM(net_pnl_usd), 0)::numeric(14, 2)
  INTO v_deal_count, v_net_pnl
  FROM public.copier_closed_deals
  WHERE subscription_id = p_subscription_id;

  UPDATE public.copy_subscriptions
  SET cumulative_net_pnl_usd = v_net_pnl
  WHERE id = p_subscription_id;

  v_prev_hwm := COALESCE(v_sub.hwm_usd, 0);
  v_gain := GREATEST(0, v_net_pnl - v_prev_hwm);

  IF v_gain <= 0 THEN
    RETURN jsonb_build_object(
      'skipped', true,
      'reason', 'NO_NEW_HIGH',
      'cumulative_net_pnl_usd', v_net_pnl,
      'prev_hwm_usd', v_prev_hwm
    );
  END IF;

  v_fee := ROUND((v_gain * 0.30)::numeric, 2);

  INSERT INTO public.hwm_fee_drafts (
    subscription_id,
    settlement_date,
    deal_count,
    cumulative_net_pnl_usd,
    prev_hwm_usd,
    new_hwm_usd,
    gain_usd,
    fee_usd,
    status
  ) VALUES (
    p_subscription_id,
    p_settlement_date,
    v_deal_count,
    v_net_pnl,
    v_prev_hwm,
    v_net_pnl,
    v_gain,
    v_fee,
    'DRAFT'
  )
  RETURNING id INTO v_draft_id;

  RETURN jsonb_build_object(
    'skipped', false,
    'draft_id', v_draft_id,
    'deal_count', v_deal_count,
    'cumulative_net_pnl_usd', v_net_pnl,
    'prev_hwm_usd', v_prev_hwm,
    'new_hwm_usd', v_net_pnl,
    'gain_usd', v_gain,
    'fee_usd', v_fee
  );
END;
$$;

-- Approve a DRAFT fee: charge once and update HWM in the SAME transaction.
CREATE OR REPLACE FUNCTION public.approve_hwm_fee_draft(
  p_draft_id UUID,
  p_admin_user_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_draft public.hwm_fee_drafts%ROWTYPE;
  v_sub public.copy_subscriptions%ROWTYPE;
  v_wallet public.client_wallets%ROWTYPE;
  v_ref TEXT;
  v_fee NUMERIC(14, 2);
  v_deducted NUMERIC(14, 2);
  v_unpaid NUMERIC(14, 2);
  v_balance_after NUMERIC(14, 2);
  v_owed_after NUMERIC(14, 2);
  v_new_hwm NUMERIC(14, 2);
  v_current_net_pnl NUMERIC(14, 2) := 0;
  v_paused_count INT := 0;
BEGIN
  v_ref := 'hwm_draft:' || p_draft_id::text;

  SELECT * INTO v_draft
  FROM public.hwm_fee_drafts
  WHERE id = p_draft_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'NOT_FOUND');
  END IF;

  IF v_draft.status <> 'DRAFT' THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'NOT_DRAFT', 'status', v_draft.status);
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.client_wallet_ledger
    WHERE reference = v_ref
  ) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'ALREADY_CHARGED');
  END IF;

  SELECT * INTO v_sub
  FROM public.copy_subscriptions
  WHERE id = v_draft.subscription_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'SUBSCRIPTION_NOT_FOUND');
  END IF;

  -- Re-sum copier_closed_deals; refuse if new/changed deals invalidate the draft.
  SELECT COALESCE(SUM(net_pnl_usd), 0)::numeric(14, 2)
  INTO v_current_net_pnl
  FROM public.copier_closed_deals
  WHERE subscription_id = v_sub.id;

  IF v_current_net_pnl <> v_draft.cumulative_net_pnl_usd THEN
    RETURN jsonb_build_object(
      'ok', false,
      'reason', 'DEALS_CHANGED',
      'draft_net_pnl_usd', v_draft.cumulative_net_pnl_usd,
      'current_net_pnl_usd', v_current_net_pnl
    );
  END IF;

  INSERT INTO public.client_wallets (user_id, balance_usd, owed_fees_usd)
  VALUES (v_sub.user_id, 0, 0)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_wallet
  FROM public.client_wallets
  WHERE user_id = v_sub.user_id
  FOR UPDATE;

  v_fee := GREATEST(0, v_draft.fee_usd);
  v_deducted := LEAST(v_fee, v_wallet.balance_usd);
  v_unpaid := v_fee - v_deducted;
  v_balance_after := v_wallet.balance_usd - v_deducted;
  v_owed_after := v_wallet.owed_fees_usd + v_unpaid;
  v_new_hwm := GREATEST(COALESCE(v_sub.hwm_usd, 0), v_draft.new_hwm_usd);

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
      v_sub.id,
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

  UPDATE public.hwm_fee_drafts
  SET status = 'APPROVED',
      reviewed_by = p_admin_user_id,
      reviewed_at = now()
  WHERE id = p_draft_id;

  UPDATE public.copy_subscriptions
  SET hwm_usd = v_new_hwm
  WHERE id = v_sub.id;

  INSERT INTO public.hwm_settlement_logs (
    subscription_id,
    draft_id,
    settlement_date,
    realized_pnl_delta,
    prev_hwm,
    new_hwm,
    deduction_usd,
    buffer_before,
    buffer_after,
    status_after
  ) VALUES (
    v_sub.id,
    p_draft_id,
    v_draft.settlement_date,
    v_draft.gain_usd,
    v_draft.prev_hwm_usd,
    v_new_hwm,
    v_fee,
    v_wallet.balance_usd,
    v_balance_after,
    CASE
      WHEN v_fee > 0 AND v_balance_after <= 0 THEN 'PAUSED'
      ELSE v_sub.status
    END
  );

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
    'ok', true,
    'draft_id', p_draft_id,
    'fee_usd', v_fee,
    'deducted_usd', v_deducted,
    'unpaid_usd', v_unpaid,
    'new_hwm_usd', v_new_hwm,
    'balance_after', v_balance_after,
    'owed_after', v_owed_after,
    'paused_for_buffer', v_paused_count
  );
END;
$$;

-- Hard safety lock: disable direct charging in settle_subscription_hwm so
-- no cron or route can charge without admin approval.
CREATE OR REPLACE FUNCTION public.settle_subscription_hwm(
  p_subscription_id UUID,
  p_settlement_date DATE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN public.create_hwm_fee_draft(p_subscription_id, p_settlement_date);
END;
$$;

-- Reject a DRAFT fee: charges nothing, keeps HWM unchanged, allows a new draft.
CREATE OR REPLACE FUNCTION public.reject_hwm_fee_draft(
  p_draft_id UUID,
  p_admin_user_id UUID,
  p_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_draft public.hwm_fee_drafts%ROWTYPE;
BEGIN
  SELECT * INTO v_draft
  FROM public.hwm_fee_drafts
  WHERE id = p_draft_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'NOT_FOUND');
  END IF;

  IF v_draft.status <> 'DRAFT' THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'NOT_DRAFT', 'status', v_draft.status);
  END IF;

  UPDATE public.hwm_fee_drafts
  SET status = 'REJECTED',
      reviewed_by = p_admin_user_id,
      reviewed_at = now(),
      review_note = p_note
  WHERE id = p_draft_id;

  RETURN jsonb_build_object(
    'ok', true,
    'draft_id', p_draft_id,
    'status', 'REJECTED'
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_hwm_fee_draft(UUID, DATE) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_hwm_fee_draft(UUID, DATE) TO service_role;

REVOKE EXECUTE ON FUNCTION public.approve_hwm_fee_draft(UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.approve_hwm_fee_draft(UUID, UUID) TO service_role;

REVOKE EXECUTE ON FUNCTION public.reject_hwm_fee_draft(UUID, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reject_hwm_fee_draft(UUID, UUID, TEXT) TO service_role;

REVOKE EXECUTE ON FUNCTION public.settle_subscription_hwm(UUID, DATE) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.settle_subscription_hwm(UUID, DATE) TO service_role;

COMMIT;
