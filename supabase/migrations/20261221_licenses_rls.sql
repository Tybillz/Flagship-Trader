-- Safe, idempotent migration for public.licenses + strict RLS lockdown.
-- Matched against live Supabase schema output (2026-12-21).
-- Safe to run on the existing table: CREATE TABLE IF NOT EXISTS is a no-op,
-- unique constraints are checked before adding, and existing policies are dropped.

CREATE TABLE IF NOT EXISTS public.licenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id),
  product_id uuid NOT NULL REFERENCES public.products(id),
  access_type text NOT NULL CHECK (access_type = ANY (ARRAY['PURCHASE'::text, 'RENT'::text])),
  status text DEFAULT 'ACTIVE'::text CHECK (status = ANY (ARRAY['ACTIVE'::text, 'EXPIRED'::text, 'REVOKED'::text])),
  bound_account_number text,
  license_key text NOT NULL,
  paystack_reference text NOT NULL,
  amount_paid_ngn integer NOT NULL,
  expires_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Add unique constraint on license_key if missing (already exists as licenses_license_key_key on live)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'licenses'
      AND c.contype = 'u'
      AND array_to_string(ARRAY(
        SELECT a.attname
        FROM unnest(c.conkey) AS k(attnum)
        JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = k.attnum
        ORDER BY a.attnum
      ), ',') = 'license_key'
  ) THEN
    ALTER TABLE public.licenses
      ADD CONSTRAINT licenses_license_key_key UNIQUE (license_key);
  END IF;
END $$;

-- Add unique constraint on paystack_reference if missing (already exists as licenses_paystack_reference_key on live)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'licenses'
      AND c.contype = 'u'
      AND array_to_string(ARRAY(
        SELECT a.attname
        FROM unnest(c.conkey) AS k(attnum)
        JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = k.attnum
        ORDER BY a.attnum
      ), ',') = 'paystack_reference'
  ) THEN
    ALTER TABLE public.licenses
      ADD CONSTRAINT licenses_paystack_reference_key UNIQUE (paystack_reference);
  END IF;
END $$;

-- Enable Row Level Security
ALTER TABLE public.licenses ENABLE ROW LEVEL SECURITY;

-- Explicitly drop known live policies, then any remaining policies on public.licenses
DROP POLICY IF EXISTS "Users bind account on own licenses" ON public.licenses;
DROP POLICY IF EXISTS "Users view own licenses" ON public.licenses;

DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'licenses'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.licenses', pol.policyname);
  END LOOP;
END $$;

-- Allow authenticated users to SELECT only their own licenses
CREATE POLICY "licenses_select_own"
  ON public.licenses
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Prevent all client-side INSERT, UPDATE, and DELETE (service_role bypasses RLS)
REVOKE INSERT, UPDATE, DELETE ON public.licenses FROM anon, authenticated;
GRANT SELECT ON public.licenses TO authenticated;
