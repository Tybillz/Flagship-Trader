-- Editable manual copier_count per strategy (no auto-increment, no randomization)
CREATE TABLE IF NOT EXISTS public.strategies (
  id text PRIMARY KEY,
  name text NOT NULL,
  copier_count integer NOT NULL DEFAULT 0 CHECK (copier_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.strategies ENABLE ROW LEVEL SECURITY;

-- Public read access for the /systems page
DROP POLICY IF EXISTS "Public can read strategy copier counts" ON public.strategies;
CREATE POLICY "Public can read strategy copier counts"
  ON public.strategies
  FOR SELECT
  USING (true);

-- Seed existing strategies at 0 (idempotent)
INSERT INTO public.strategies (id, name, copier_count)
VALUES
  ('gold-capital-shield', 'Gold Capital Shield', 0),
  ('gold-momentum-engine', 'Gold Momentum Engine', 0),
  ('gold-volatility-accelerator', 'Gold Volatility Accelerator', 0),
  ('echobeat-multi-currency-aggregator', 'EchoBeat Multi-Currency Aggregator', 0)
ON CONFLICT (id) DO NOTHING;
