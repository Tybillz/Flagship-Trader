-- Create public.copy_subscriptions table
create table if not exists public.copy_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  strategy_id text not null,
  strategy_name text not null,
  platform text not null default 'MT5' check (platform in ('MT4', 'MT5')),
  broker_server text not null,
  account_number text not null,
  risk_multiplier numeric not null default 1.0,
  status text not null default 'CONNECTING' check (
    status in ('CONNECTING', 'ACTIVE', 'PAUSED', 'DISCONNECTED')
  ),
  metaapi_account_id text,
  paystack_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Ensure any missing columns are added safely if table already existed
alter table public.copy_subscriptions add column if not exists strategy_id text;
alter table public.copy_subscriptions add column if not exists strategy_name text;
alter table public.copy_subscriptions add column if not exists platform text not null default 'MT5';
alter table public.copy_subscriptions add column if not exists broker_server text;
alter table public.copy_subscriptions add column if not exists account_number text;
alter table public.copy_subscriptions add column if not exists risk_multiplier numeric not null default 1.0;
alter table public.copy_subscriptions add column if not exists status text not null default 'CONNECTING';
alter table public.copy_subscriptions add column if not exists metaapi_account_id text;
alter table public.copy_subscriptions add column if not exists paystack_reference text;
alter table public.copy_subscriptions add column if not exists created_at timestamptz not null default now();
alter table public.copy_subscriptions add column if not exists updated_at timestamptz not null default now();

-- Enable Row Level Security
alter table public.copy_subscriptions enable row level security;

-- Users can view only their own subscriptions
drop policy if exists "Users can view own copy subscriptions" on public.copy_subscriptions;
create policy "Users can view own copy subscriptions"
  on public.copy_subscriptions
  for select
  using (auth.uid() = user_id);

-- Users can insert only their own subscriptions
drop policy if exists "Users can create own copy subscriptions" on public.copy_subscriptions;
create policy "Users can create own copy subscriptions"
  on public.copy_subscriptions
  for insert
  with check (auth.uid() = user_id);

-- Users can update only their own subscriptions
drop policy if exists "Users can update own copy subscriptions" on public.copy_subscriptions;
create policy "Users can update own copy subscriptions"
  on public.copy_subscriptions
  for update
  using (auth.uid() = user_id);

-- Auto-update updated_at timestamp
create or replace function public.set_copy_subscriptions_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_copy_subscriptions_updated_at on public.copy_subscriptions;
create trigger trg_copy_subscriptions_updated_at
  before update on public.copy_subscriptions
  for each row
  execute function public.set_copy_subscriptions_updated_at();
