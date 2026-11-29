-- Run once in the Supabase SQL editor. Each signed-in user can only see and change their own builds.
create table if not exists public.builds (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) <= 80),
  data jsonb not null check (pg_column_size(data) < 65536),
  updated_at timestamptz not null default now()
);

create index if not exists builds_user_id_idx on public.builds (user_id);

alter table public.builds enable row level security;

create policy "read own builds" on public.builds for select using (auth.uid() = user_id);
create policy "insert own builds" on public.builds for insert with check (auth.uid() = user_id);
create policy "update own builds" on public.builds for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own builds" on public.builds for delete using (auth.uid() = user_id);
