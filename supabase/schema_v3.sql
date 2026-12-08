-- ============================================================================
-- The Dev's Pixel Room v3.0 — Supabase Cloud Server & Social Room Schema
-- Run this migration once inside Supabase Dashboard -> SQL Editor.
-- ============================================================================

-- 1. Explorer Cloud Profiles (cross-device save sync)
create table if not exists public.explorer_profiles (
  visitor_id text primary key,
  display_name text default 'Explorer',
  xp integer not null default 0,
  discovered_ids text[] not null default '{}',
  collected_ids text[] not null default '{}',
  collected_shards text[] not null default '{}',
  unlocked_trophies text[] not null default '{}',
  completed_quest_ids text[] not null default '{}',
  unlocked_achievements text[] not null default '{}',
  holo_blueprint_unlocked boolean not null default false,
  room_awakened boolean not null default false,
  avatar_flannel text not null default 'navy',
  avatar_accessory text not null default 'none',
  rug_theme text not null default 'terracotta',
  best_speedrun_ms integer,
  updated_at timestamptz not null default now()
);

alter table public.explorer_profiles enable row level security;

drop policy if exists "Public read explorer_profiles" on public.explorer_profiles;
create policy "Public read explorer_profiles"
  on public.explorer_profiles for select using (true);

drop policy if exists "Public insert explorer_profiles" on public.explorer_profiles;
create policy "Public insert explorer_profiles"
  on public.explorer_profiles for insert with check (true);

drop policy if exists "Public update explorer_profiles" on public.explorer_profiles;
create policy "Public update explorer_profiles"
  on public.explorer_profiles for update using (true) with check (true);

-- 2. Speedrun Challenge Leaderboard (8/8 Hidden Relics)
create table if not exists public.speedrun_runs (
  id bigint generated always as identity primary key,
  visitor_id text,
  player_name text not null,
  duration_ms integer not null check (duration_ms >= 1000),
  relics_count integer not null default 8,
  shards_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists speedrun_runs_duration_idx
  on public.speedrun_runs (duration_ms asc);

alter table public.speedrun_runs enable row level security;

drop policy if exists "Public read speedrun_runs" on public.speedrun_runs;
create policy "Public read speedrun_runs"
  on public.speedrun_runs for select using (true);

drop policy if exists "Public insert speedrun_runs" on public.speedrun_runs;
create policy "Public insert speedrun_runs"
  on public.speedrun_runs for insert with check (true);

-- 3. Global Community Room Telemetry (Singleton Row id = 1)
create table if not exists public.room_world_state (
  id integer primary key default 1,
  total_visits bigint not null default 0,
  total_cat_pets bigint not null default 0,
  total_cipher_solves bigint not null default 0,
  updated_at timestamptz not null default now()
);

insert into public.room_world_state (id, total_visits, total_cat_pets, total_cipher_solves)
values (1, 0, 0, 0)
on conflict (id) do nothing;

alter table public.room_world_state enable row level security;

drop policy if exists "Public read room_world_state" on public.room_world_state;
create policy "Public read room_world_state"
  on public.room_world_state for select using (true);

create or replace function public.increment_room_stat(stat_name text)
returns public.room_world_state
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_row public.room_world_state;
begin
  insert into public.room_world_state (id, total_visits, total_cat_pets, total_cipher_solves)
  values (1, 0, 0, 0)
  on conflict (id) do nothing;

  if stat_name = 'total_visits' then
    update public.room_world_state
    set total_visits = total_visits + 1, updated_at = now()
    where id = 1
    returning * into updated_row;
  elsif stat_name = 'total_cat_pets' then
    update public.room_world_state
    set total_cat_pets = total_cat_pets + 1, updated_at = now()
    where id = 1
    returning * into updated_row;
  elsif stat_name = 'total_cipher_solves' then
    update public.room_world_state
    set total_cipher_solves = total_cipher_solves + 1, updated_at = now()
    where id = 1
    returning * into updated_row;
  else
    select * into updated_row from public.room_world_state where id = 1;
  end if;

  return updated_row;
end;
$$;

grant execute on function public.increment_room_stat(text) to anon, authenticated;

-- 4. Existing Guestbook & Arcade Game Scores (idempotent safety)
create table if not exists public.guestbook (
  id bigint generated always as identity primary key,
  author_name text not null default 'Visitor',
  message text not null,
  color text not null default '#fef08a',
  is_approved boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.guestbook enable row level security;

drop policy if exists "Public read guestbook" on public.guestbook;
create policy "Public read guestbook"
  on public.guestbook for select using (true);

drop policy if exists "Public insert guestbook" on public.guestbook;
create policy "Public insert guestbook"
  on public.guestbook for insert with check (true);

create table if not exists public.game_scores (
  id bigint generated always as identity primary key,
  game_name text not null,
  player_name text not null default 'Player',
  score integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.game_scores enable row level security;

drop policy if exists "Public read game_scores" on public.game_scores;
create policy "Public read game_scores"
  on public.game_scores for select using (true);

drop policy if exists "Public insert game_scores" on public.game_scores;
create policy "Public insert game_scores"
  on public.game_scores for insert with check (true);

-- Enable Realtime Postgres Changes for Guestbook 3D Wall
do $$
begin
  alter publication supabase_realtime add table public.guestbook;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;
