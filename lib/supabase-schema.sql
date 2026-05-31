-- Run this in your Supabase SQL editor to set up the schema

create table if not exists topics (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz default now()
);

create table if not exists briefings (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid references topics(id) on delete cascade,
  sentiment text not null,
  sentiment_label text not null,
  sentiment_emoji text not null,
  headlines jsonb not null default '[]',
  refreshed_at timestamptz default now()
);

create table if not exists daily_pulse (
  id uuid primary key default gen_random_uuid(),
  summary text not null,
  emoji text not null,
  created_at timestamptz default now()
);

-- Seed default topics
insert into topics (name) values
  ('Global Markets & Stocks'),
  ('Global Supply Chain & Trade'),
  ('Major Geopolitics & Policy News'),
  ('Indonesia Economy, Startup & Innovation'),
  ('Singapore Economy & Policy')
on conflict (name) do nothing;

-- Enable RLS but allow all (single-user app, no auth)
alter table topics enable row level security;
alter table briefings enable row level security;
alter table daily_pulse enable row level security;

create policy "allow all" on topics for all using (true) with check (true);
create policy "allow all" on briefings for all using (true) with check (true);
create policy "allow all" on daily_pulse for all using (true) with check (true);
