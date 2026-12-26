-- Verified master account trade history and daily snapshots (no account numbers stored).
-- Review before applying; do NOT run automatically.

CREATE TABLE IF NOT EXISTS public.master_deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_id TEXT NOT NULL,
  deal_ticket BIGINT NOT NULL,
  position_id BIGINT,
  deal_type TEXT NOT NULL,          -- 'BUY', 'SELL', 'BALANCE', 'CREDIT'
  entry_type TEXT NOT NULL,         -- 'IN', 'OUT', 'INOUT', 'OUT_BY', 'BALANCE'
  symbol TEXT,                      -- NULL for deposits/withdrawals
  volume NUMERIC(14, 4) NOT NULL DEFAULT 0,
  open_time TIMESTAMPTZ,
  close_time TIMESTAMPTZ NOT NULL,
  open_price NUMERIC(18, 6),
  close_price NUMERIC(18, 6),
  profit_usd NUMERIC(14, 2) NOT NULL DEFAULT 0,
  swap_usd NUMERIC(14, 2) NOT NULL DEFAULT 0,
  commission_usd NUMERIC(14, 2) NOT NULL DEFAULT 0,
  net_pnl_usd NUMERIC(14, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (strategy_id, deal_ticket)
);

CREATE INDEX IF NOT EXISTS idx_master_deals_strategy_close_time
  ON public.master_deals (strategy_id, close_time DESC);

CREATE TABLE IF NOT EXISTS public.master_account_daily_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_id TEXT NOT NULL,
  snapshot_date DATE NOT NULL,
  account_mode TEXT NOT NULL DEFAULT 'DEMO' CHECK (account_mode IN ('LIVE', 'DEMO')),
  balance_usd NUMERIC(14, 2) NOT NULL,
  equity_usd NUMERIC(14, 2) NOT NULL,
  floating_pnl_usd NUMERIC(14, 2) NOT NULL DEFAULT 0,
  peak_equity_usd NUMERIC(14, 2) NOT NULL DEFAULT 0,
  lowest_equity_usd NUMERIC(14, 2) NOT NULL DEFAULT 0,
  max_drawdown_pct NUMERIC(8, 2) NOT NULL DEFAULT 0,
  total_deposits_usd NUMERIC(14, 2) NOT NULL DEFAULT 0,
  total_withdrawals_usd NUMERIC(14, 2) NOT NULL DEFAULT 0,
  daily_cashflow_usd NUMERIC(14, 2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (strategy_id, snapshot_date)
);

CREATE INDEX IF NOT EXISTS idx_master_daily_strategy_date
  ON public.master_account_daily_snapshots (strategy_id, snapshot_date ASC);

-- Row Level Security: public read-only, NO public write access.
ALTER TABLE public.master_deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_account_daily_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read master_deals" ON public.master_deals;
CREATE POLICY "Public read master_deals"
  ON public.master_deals
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Public read master_account_daily_snapshots" ON public.master_account_daily_snapshots;
CREATE POLICY "Public read master_account_daily_snapshots"
  ON public.master_account_daily_snapshots
  FOR SELECT
  USING (true);
