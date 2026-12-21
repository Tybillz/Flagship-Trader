-- Payments ledger for manual bank transfer & crypto USDT pending top-ups
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  provider text NOT NULL CHECK (provider IN ('paystack', 'manual_bank', 'crypto_usdt')),
  payment_type text NOT NULL DEFAULT 'BUFFER_TOPUP',
  subscription_id uuid REFERENCES public.copy_subscriptions(id) ON DELETE SET NULL,
  user_id uuid,
  email text,
  amount_usd numeric(12, 2) NOT NULL CHECK (amount_usd > 0),
  amount_ngn numeric(14, 2),
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  tx_hash text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  approved_at timestamptz,
  approved_by uuid
);

CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_subscription_id ON public.payments(subscription_id);

-- Ensure idempotency columns exist on copy_subscriptions
ALTER TABLE public.copy_subscriptions
  ADD COLUMN IF NOT EXISTS last_topup_reference text,
  ADD COLUMN IF NOT EXISTS applied_topup_refs text[] NOT NULL DEFAULT '{}'::text[];
