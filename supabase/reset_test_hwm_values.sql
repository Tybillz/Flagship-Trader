-- Run manually ONLY after inspecting existing test values.
-- Step 1: Inspect current non-zero test values.
SELECT
  id,
  account_number,
  broker_server,
  strategy_name,
  cumulative_net_pnl_usd,
  hwm_usd
FROM public.copy_subscriptions
WHERE COALESCE(cumulative_net_pnl_usd, 0) <> 0
   OR COALESCE(hwm_usd, 0) <> 0
ORDER BY created_at DESC;

-- Step 2: Reset test values to 0 (run only when ready).
-- UPDATE public.copy_subscriptions
-- SET cumulative_net_pnl_usd = 0,
--     hwm_usd = 0
-- WHERE COALESCE(cumulative_net_pnl_usd, 0) <> 0
--    OR COALESCE(hwm_usd, 0) <> 0;
