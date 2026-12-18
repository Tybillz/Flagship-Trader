-- High-Water Mark & Credit Buffer columns on copy_subscriptions
ALTER TABLE public.copy_subscriptions
  ADD COLUMN IF NOT EXISTS hwm_usd NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS cumulative_net_pnl_usd NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS credit_buffer_usd NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS account_balance_usd NUMERIC(12, 2) NOT NULL DEFAULT 500.00,
  ADD COLUMN IF NOT EXISTS pause_reason TEXT;

-- Immutable EOD settlement ledger
CREATE TABLE IF NOT EXISTS public.hwm_settlement_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES public.copy_subscriptions(id) ON DELETE CASCADE,
  settlement_date DATE NOT NULL,
  realized_pnl_delta NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  prev_hwm NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  new_hwm NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  deduction_usd NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  buffer_before NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  buffer_after NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  status_after TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (subscription_id, settlement_date)
);
