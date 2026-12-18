-- Create public.custom_bot_requests table
create table if not exists public.custom_bot_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  platform text not null check (platform in ('MT4', 'MT5', 'BOTH')),
  market_pairs text not null,
  timeframe text not null,
  strategy_rules text not null,
  budget_tier text not null,
  status text not null default 'SUBMITTED' check (
    status in ('SUBMITTED', 'SCOPING', 'QUOTED', 'IN_DEVELOPMENT', 'DELIVERED', 'CANCELLED')
  ),
  quote_amount_ngn integer,
  admin_notes text,
  delivery_file_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.custom_bot_requests enable row level security;

-- Users can view only their own requests
create policy "Users can view own custom bot requests"
  on public.custom_bot_requests
  for select
  using (auth.uid() = user_id);

-- Users can insert only their own requests
create policy "Users can create own custom bot requests"
  on public.custom_bot_requests
  for insert
  with check (auth.uid() = user_id);

-- Auto-update updated_at timestamp
create or replace function public.set_custom_bot_requests_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_custom_bot_requests_updated_at on public.custom_bot_requests;
create trigger trg_custom_bot_requests_updated_at
  before update on public.custom_bot_requests
  for each row
  execute function public.set_custom_bot_requests_updated_at();
