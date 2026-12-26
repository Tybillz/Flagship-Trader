-- Add account_currency to master_account_daily_snapshots for cent accounts (e.g. USC).
-- Review before applying; do NOT run automatically.

ALTER TABLE public.master_account_daily_snapshots
  ADD COLUMN IF NOT EXISTS account_currency TEXT NOT NULL DEFAULT 'USD';
