-- Multi-account support for master_deals and master_account_daily_snapshots
-- Prevents one broker account from overwriting another account's history.
-- Do NOT run automatically; review before applying.
-- Never store account numbers publicly; use non-identifying account_key labels.

ALTER TABLE public.master_deals
  ADD COLUMN IF NOT EXISTS account_key text,
  ADD COLUMN IF NOT EXISTS broker text;

ALTER TABLE public.master_account_daily_snapshots
  ADD COLUMN IF NOT EXISTS account_key text,
  ADD COLUMN IF NOT EXISTS broker text;

-- 1. Tag reconciled Gold Momentum Engine deals using ticket series (from MT5 reports)
-- CapitalXtend series: tickets 118M-126M
UPDATE public.master_deals
   SET account_key = 'capitalxtend-1',
       broker = 'CapitalXtend'
 WHERE strategy_id = 'gold-momentum-engine'
   AND account_key IS NULL
   AND deal_ticket BETWEEN 118000000 AND 130000000;

-- HFM series: tickets 25,100,000,000-25,300,000,000 (11 digits)
UPDATE public.master_deals
   SET account_key = 'hfm-1',
       broker = 'HFM'
 WHERE strategy_id = 'gold-momentum-engine'
   AND account_key IS NULL
   AND deal_ticket BETWEEN 25100000000 AND 25300000000;

-- Any remaining untagged rows in master_deals stay NULL and should be reviewed manually (do not guess).

-- 2. Tag daily snapshots where unambiguous ONLY:
--    2026-12-27, 2026-12-28, 2026-12-29 -> HFM (balance 209.21, active during HFM period 14-30 Dec)
UPDATE public.master_account_daily_snapshots
   SET account_key = 'hfm-1',
       broker = 'HFM'
 WHERE strategy_id = 'gold-momentum-engine'
   AND account_key IS NULL
   AND snapshot_date IN ('2026-12-27', '2026-12-28', '2026-12-29');

--    2026-12-31, 2027-01-01 -> CapitalXtend (balance 199.26, active after return on 30 Dec)
UPDATE public.master_account_daily_snapshots
   SET account_key = 'capitalxtend-1',
       broker = 'CapitalXtend'
 WHERE strategy_id = 'gold-momentum-engine'
   AND account_key IS NULL
   AND snapshot_date IN ('2026-12-31', '2027-01-01');

-- FLAGGED: 2026-12-14 and 2026-12-30 have overlapping activity on both accounts.
-- They are intentionally left NULL so we never guess which account overwrote them.

-- 3. Default unassigned legacy rows before tightening constraints (keeps live reporter from failing)
--    New writes from updated FT_History_Reporter.mq5 supply account_key explicitly.
UPDATE public.master_deals
   SET account_key = 'legacy-unassigned'
 WHERE account_key IS NULL;

UPDATE public.master_account_daily_snapshots
   SET account_key = 'legacy-unassigned'
 WHERE account_key IS NULL;

ALTER TABLE public.master_deals
  ALTER COLUMN account_key SET DEFAULT 'legacy-unassigned',
  ALTER COLUMN account_key SET NOT NULL;

ALTER TABLE public.master_account_daily_snapshots
  ALTER COLUMN account_key SET DEFAULT 'legacy-unassigned',
  ALTER COLUMN account_key SET NOT NULL;

-- 4. Update unique constraints to include account_key so accounts never overwrite each other
ALTER TABLE public.master_deals
  DROP CONSTRAINT IF EXISTS master_deals_strategy_id_deal_ticket_key;

CREATE UNIQUE INDEX IF NOT EXISTS idx_master_deals_strategy_account_ticket
  ON public.master_deals (strategy_id, account_key, deal_ticket);

ALTER TABLE public.master_account_daily_snapshots
  DROP CONSTRAINT IF EXISTS master_account_daily_snapshots_strategy_id_snapshot_date_key;

CREATE UNIQUE INDEX IF NOT EXISTS idx_master_snapshots_strategy_account_date
  ON public.master_account_daily_snapshots (strategy_id, account_key, snapshot_date);
