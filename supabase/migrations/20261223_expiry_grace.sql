-- Add server-managed grace window timestamp for expired / buffer-depleted subscriptions.
-- Manual ADMIN_HOLD and admin suspensions do not use this grace window.
-- Review before applying; do NOT run automatically.

ALTER TABLE public.copy_subscriptions
  ADD COLUMN IF NOT EXISTS grace_started_at TIMESTAMPTZ NULL;

-- Optional helper index for inspecting active grace windows
CREATE INDEX IF NOT EXISTS idx_copy_subscriptions_grace_started_at
  ON public.copy_subscriptions (grace_started_at)
  WHERE grace_started_at IS NOT NULL;
