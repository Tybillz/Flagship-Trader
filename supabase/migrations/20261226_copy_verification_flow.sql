-- Add verification workflow columns to copy_subscriptions.
-- Review before applying; do NOT run automatically.

ALTER TABLE public.copy_subscriptions
  ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'PENDING_VERIFICATION',
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
  ADD COLUMN IF NOT EXISTS password_reset_allowed BOOLEAN NOT NULL DEFAULT false;

-- Keep existing ACTIVE and PAUSED subscriptions approved after migration.
UPDATE public.copy_subscriptions
SET verification_status = 'APPROVED'
WHERE status IN ('ACTIVE', 'PAUSED');
