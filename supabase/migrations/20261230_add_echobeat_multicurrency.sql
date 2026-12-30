-- Add EchoBeat Multicurrency Aggregator to public.products (hidden until approved for publish)
-- Idempotent: updates existing row if product ID already exists.
-- Review before applying to the live database.

INSERT INTO public.products (
  id,
  slug,
  title,
  category,
  platform,
  summary,
  description,
  buy_price_ngn,
  rent_monthly_ngn,
  win_rate,
  max_drawdown,
  profit_factor,
  file_path,
  is_active
)
VALUES (
  '41686e62-65ea-4198-ad32-3920ff777517',
  'echobeat-multicurrency-aggregator',
  'EchoBeat Multicurrency Aggregator',
  'EA',
  'MT5',
  'Multi-pair MT5 EA that runs up to 18 Forex pairs. It adds larger positions as price moves against a trade, including during news, and closes them at a shared target. Drawdowns can be large, profit is not guaranteed, and you could lose a large part of your balance.',
  'Multi-pair MT5 EA that runs up to 18 Forex pairs. It adds larger positions as price moves against a trade, including during news, and closes them at a shared target. Drawdowns can be large, profit is not guaranteed, and you could lose a large part of your balance.',
  300000,
  20000,
  NULL,
  NULL,
  NULL,
  NULL,
  false
)
ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  title = EXCLUDED.title,
  category = EXCLUDED.category,
  platform = EXCLUDED.platform,
  summary = EXCLUDED.summary,
  description = EXCLUDED.description,
  buy_price_ngn = EXCLUDED.buy_price_ngn,
  rent_monthly_ngn = EXCLUDED.rent_monthly_ngn,
  win_rate = NULL,
  max_drawdown = NULL,
  is_active = false;
