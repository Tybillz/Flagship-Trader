CREATE TABLE IF NOT EXISTS public.master_account_snapshots (
  id BIGSERIAL PRIMARY KEY,
  strategy_name TEXT NOT NULL,
  equity_usd NUMERIC(14, 2) NOT NULL,
  daily_pnl_usd NUMERIC(14, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_master_account_snapshots_updated_at
  ON public.master_account_snapshots (updated_at DESC);

ALTER TABLE public.master_account_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read of master account snapshots"
  ON public.master_account_snapshots;

CREATE POLICY "Allow public read of master account snapshots"
  ON public.master_account_snapshots
  FOR SELECT
  USING (true);
