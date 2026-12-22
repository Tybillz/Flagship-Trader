-- Rate limit failed POST /api/licenses/verify attempts per IP (20 in 10 minutes).
-- Successful checks are never counted and are still allowed even from a limited IP.

CREATE TABLE IF NOT EXISTS public.license_verify_failures (
  ip text PRIMARY KEY,
  window_start timestamptz NOT NULL DEFAULT now(),
  fail_count integer NOT NULL DEFAULT 0
);

ALTER TABLE public.license_verify_failures ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.license_verify_failures FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.license_verify_failures TO service_role;

CREATE OR REPLACE FUNCTION public.record_license_verify_failure(
  p_ip text,
  p_window_seconds integer DEFAULT 600
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer;
  v_now timestamptz := now();
  v_window interval := make_interval(secs => GREATEST(p_window_seconds, 1));
BEGIN
  INSERT INTO public.license_verify_failures (ip, window_start, fail_count)
  VALUES (p_ip, v_now, 1)
  ON CONFLICT (ip) DO UPDATE
  SET
    window_start = CASE
      WHEN public.license_verify_failures.window_start + v_window <= v_now THEN v_now
      ELSE public.license_verify_failures.window_start
    END,
    fail_count = CASE
      WHEN public.license_verify_failures.window_start + v_window <= v_now THEN 1
      ELSE public.license_verify_failures.fail_count + 1
    END
  RETURNING fail_count INTO v_count;

  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.record_license_verify_failure(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_license_verify_failure(text, integer) TO service_role;
