-- Subscription pause lock & ownership metadata
ALTER TABLE public.copy_subscriptions
  ADD COLUMN IF NOT EXISTS pause_reason TEXT NOT NULL DEFAULT 'NONE',
  ADD COLUMN IF NOT EXISTS paused_by TEXT,
  ADD COLUMN IF NOT EXISTS paused_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS vps_status TEXT NOT NULL DEFAULT 'ACTIVE';
