-- Prevent duplicate copytrading subscriptions for the same MT4/MT5 account number.
-- Before running, verify no duplicates exist:
--
-- SELECT trim(account_number) AS acct, COUNT(*) AS cnt
-- FROM public.copy_subscriptions
-- GROUP BY trim(account_number)
-- HAVING COUNT(*) > 1;

CREATE UNIQUE INDEX IF NOT EXISTS idx_copy_subscriptions_account_number_unique
  ON public.copy_subscriptions (trim(account_number));
