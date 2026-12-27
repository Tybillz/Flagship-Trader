BEGIN;

ALTER TABLE public.copy_subscriptions
  ADD COLUMN IF NOT EXISTS hfm_credit_claimed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS hfm_credit_marked_at timestamptz NULL;

-- Enforce at most one marked HFM credit per client (user_id).
CREATE UNIQUE INDEX IF NOT EXISTS copy_subscriptions_one_hfm_credit_per_user
  ON public.copy_subscriptions (user_id)
  WHERE hfm_credit_marked_at IS NOT NULL;

COMMIT;
