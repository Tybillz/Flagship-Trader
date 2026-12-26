-- Separate encrypted MT5 trading password storage and reveal audit log.
-- Review before applying; do NOT run automatically.

CREATE TABLE IF NOT EXISTS public.copy_subscription_credentials (
  subscription_id UUID PRIMARY KEY REFERENCES public.copy_subscriptions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  encrypted_password TEXT NOT NULL,
  key_version TEXT NOT NULL DEFAULT 'v1',
  consent_accepted_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.copy_subscription_credentials ENABLE ROW LEVEL SECURITY;

-- Deny all direct client and public access; server service_role bypasses RLS.
REVOKE ALL ON TABLE public.copy_subscription_credentials FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.credential_reveal_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES public.copy_subscriptions(id) ON DELETE CASCADE,
  admin_user_id UUID NOT NULL,
  admin_email TEXT NOT NULL,
  revealed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ip_address TEXT,
  user_agent TEXT
);

ALTER TABLE public.credential_reveal_logs ENABLE ROW LEVEL SECURITY;

-- Deny all direct client and public access; server service_role bypasses RLS.
REVOKE ALL ON TABLE public.credential_reveal_logs FROM PUBLIC, anon, authenticated;
