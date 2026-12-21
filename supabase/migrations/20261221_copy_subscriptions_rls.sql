-- Safe, idempotent RLS lockdown for public.copy_subscriptions.
-- Drops all permissive client write policies, allows SELECT-own only,
-- and revokes INSERT, UPDATE, and DELETE from anon and authenticated.
-- All mutations go through server routes using service_role (which bypasses RLS).

ALTER TABLE public.copy_subscriptions ENABLE ROW LEVEL SECURITY;

-- Explicitly drop known live policies, then any remaining policies
DROP POLICY IF EXISTS "Users can create own copy subscriptions" ON public.copy_subscriptions;
DROP POLICY IF EXISTS "Users can update own copy subscriptions" ON public.copy_subscriptions;
DROP POLICY IF EXISTS "Users can view own copy subscriptions" ON public.copy_subscriptions;
DROP POLICY IF EXISTS "Users manage own copy subscriptions" ON public.copy_subscriptions;

DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'copy_subscriptions'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.copy_subscriptions', pol.policyname);
  END LOOP;
END $$;

-- Allow authenticated users to SELECT only their own subscriptions
CREATE POLICY "copy_subscriptions_select_own"
  ON public.copy_subscriptions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Prevent all client-side INSERT, UPDATE, and DELETE (service_role bypasses RLS)
REVOKE INSERT, UPDATE, DELETE ON public.copy_subscriptions FROM anon, authenticated;
GRANT SELECT ON public.copy_subscriptions TO authenticated;
