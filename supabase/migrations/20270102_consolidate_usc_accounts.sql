-- Consolidate EchoBeat duplicate strategy_id, tag EchoBeat & GVA as account_key = 'main-1',
-- and set account_currency = 'USC'. Does NOT touch gold-momentum-engine.
-- Do NOT run automatically; review before executing in Supabase SQL Editor.

-- 1. Private backups with NEW names (never reuse earlier backups)
CREATE TABLE IF NOT EXISTS public.master_deals_backup_20270102 AS
SELECT * FROM public.master_deals;

CREATE TABLE IF NOT EXISTS public.master_account_daily_snapshots_backup_20270102 AS
SELECT * FROM public.master_account_daily_snapshots;

ALTER TABLE public.master_deals_backup_20270102 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_account_daily_snapshots_backup_20270102 ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.master_deals_backup_20270102 FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.master_account_daily_snapshots_backup_20270102 FROM PUBLIC, anon, authenticated;

-- 2. Move EchoBeat deals & snapshots under the website's canonical ID
--    ('echobeat-multi-currency-aggregator') with account_key = 'main-1', without duplicates.
INSERT INTO public.master_deals (
  strategy_id, account_key, broker, deal_ticket, position_id, deal_type, entry_type,
  symbol, volume, open_time, close_time, open_price, close_price,
  profit_usd, swap_usd, commission_usd, net_pnl_usd
)
SELECT
  'echobeat-multi-currency-aggregator',
  'main-1',
  broker, deal_ticket, position_id, deal_type, entry_type,
  symbol, volume, open_time, close_time, open_price, close_price,
  profit_usd, swap_usd, commission_usd, net_pnl_usd
FROM public.master_deals
WHERE strategy_id IN ('echobeat-multi-currency-aggregator', 'echobeat-multicurrency-aggregator')
  AND (strategy_id = 'echobeat-multicurrency-aggregator' OR account_key = 'legacy-unassigned')
ON CONFLICT (strategy_id, account_key, deal_ticket) DO NOTHING;

DELETE FROM public.master_deals
WHERE strategy_id = 'echobeat-multicurrency-aggregator';

DELETE FROM public.master_deals
WHERE strategy_id = 'echobeat-multi-currency-aggregator'
  AND account_key = 'legacy-unassigned';

-- Step 2a: Move legacy hyphenated snapshots first
INSERT INTO public.master_account_daily_snapshots (
  strategy_id, account_key, broker, snapshot_date, account_mode, account_currency,
  balance_usd, equity_usd, floating_pnl_usd, peak_equity_usd, lowest_equity_usd,
  max_drawdown_pct, total_deposits_usd, total_withdrawals_usd, daily_cashflow_usd, updated_at
)
SELECT
  'echobeat-multi-currency-aggregator',
  'main-1',
  broker, snapshot_date, account_mode, 'USC',
  balance_usd, equity_usd, floating_pnl_usd, peak_equity_usd, lowest_equity_usd,
  max_drawdown_pct, total_deposits_usd, total_withdrawals_usd, daily_cashflow_usd, updated_at
FROM public.master_account_daily_snapshots
WHERE strategy_id = 'echobeat-multi-currency-aggregator'
  AND account_key = 'legacy-unassigned'
ON CONFLICT (strategy_id, account_key, snapshot_date) DO UPDATE SET
  balance_usd = EXCLUDED.balance_usd,
  equity_usd = EXCLUDED.equity_usd,
  floating_pnl_usd = EXCLUDED.floating_pnl_usd,
  peak_equity_usd = EXCLUDED.peak_equity_usd,
  lowest_equity_usd = EXCLUDED.lowest_equity_usd,
  max_drawdown_pct = EXCLUDED.max_drawdown_pct,
  total_deposits_usd = EXCLUDED.total_deposits_usd,
  total_withdrawals_usd = EXCLUDED.total_withdrawals_usd,
  daily_cashflow_usd = EXCLUDED.daily_cashflow_usd,
  account_currency = 'USC',
  updated_at = GREATEST(public.master_account_daily_snapshots.updated_at, EXCLUDED.updated_at);

-- Step 2b: Apply newer 'echobeat-multicurrency-aggregator' snapshots SECOND so they always win on same dates
INSERT INTO public.master_account_daily_snapshots (
  strategy_id, account_key, broker, snapshot_date, account_mode, account_currency,
  balance_usd, equity_usd, floating_pnl_usd, peak_equity_usd, lowest_equity_usd,
  max_drawdown_pct, total_deposits_usd, total_withdrawals_usd, daily_cashflow_usd, updated_at
)
SELECT
  'echobeat-multi-currency-aggregator',
  'main-1',
  broker, snapshot_date, account_mode, 'USC',
  balance_usd, equity_usd, floating_pnl_usd, peak_equity_usd, lowest_equity_usd,
  max_drawdown_pct, total_deposits_usd, total_withdrawals_usd, daily_cashflow_usd, updated_at
FROM public.master_account_daily_snapshots
WHERE strategy_id = 'echobeat-multicurrency-aggregator'
ON CONFLICT (strategy_id, account_key, snapshot_date) DO UPDATE SET
  balance_usd = EXCLUDED.balance_usd,
  equity_usd = EXCLUDED.equity_usd,
  floating_pnl_usd = EXCLUDED.floating_pnl_usd,
  peak_equity_usd = EXCLUDED.peak_equity_usd,
  lowest_equity_usd = EXCLUDED.lowest_equity_usd,
  max_drawdown_pct = EXCLUDED.max_drawdown_pct,
  total_deposits_usd = EXCLUDED.total_deposits_usd,
  total_withdrawals_usd = EXCLUDED.total_withdrawals_usd,
  daily_cashflow_usd = EXCLUDED.daily_cashflow_usd,
  account_currency = 'USC',
  updated_at = GREATEST(public.master_account_daily_snapshots.updated_at, EXCLUDED.updated_at);

DELETE FROM public.master_account_daily_snapshots
WHERE strategy_id = 'echobeat-multicurrency-aggregator';

DELETE FROM public.master_account_daily_snapshots
WHERE strategy_id = 'echobeat-multi-currency-aggregator'
  AND account_key = 'legacy-unassigned';

UPDATE public.master_account_daily_snapshots
   SET account_currency = 'USC'
 WHERE strategy_id = 'echobeat-multi-currency-aggregator'
   AND account_key = 'main-1';

-- 3. Move Gold Volatility Accelerator legacy-unassigned deals & snapshots to 'main-1' and set USC
UPDATE public.master_deals
   SET account_key = 'main-1'
 WHERE strategy_id = 'gold-volatility-accelerator'
   AND account_key = 'legacy-unassigned';

UPDATE public.master_account_daily_snapshots
   SET account_key = 'main-1',
       account_currency = 'USC'
 WHERE strategy_id = 'gold-volatility-accelerator'
   AND account_key = 'legacy-unassigned';

UPDATE public.master_account_daily_snapshots
   SET account_currency = 'USC'
 WHERE strategy_id = 'gold-volatility-accelerator'
   AND account_key = 'main-1';
