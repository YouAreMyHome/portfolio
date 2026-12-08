-- ============================================================================
-- The Dev's Pixel Room v3.1 — Cloud Hardening, Anti-Cheat & Admin Moderation
-- Run this migration once inside Supabase Dashboard -> SQL Editor AFTER schema_v3.sql.
-- 100% idempotent (safe to re-run).
-- ============================================================================

-- 1. Anti-Cheat & Input Bounds Check Constraints
do $$
begin
  alter table public.speedrun_runs
    add constraint speedrun_runs_duration_sane
    check (duration_ms >= 8000 and duration_ms <= 3600000);
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter table public.speedrun_runs
    add constraint speedrun_runs_relics_valid
    check (relics_count = 8);
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter table public.speedrun_runs
    add constraint speedrun_runs_name_len
    check (char_length(trim(player_name)) between 1 and 24);
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter table public.guestbook
    add constraint guestbook_message_len
    check (char_length(trim(message)) between 1 and 280);
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter table public.guestbook
    add constraint guestbook_author_len
    check (char_length(trim(author_name)) between 1 and 32);
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter table public.explorer_profiles
    add constraint explorer_profiles_xp_sane
    check (xp >= 0 and xp <= 50000);
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter table public.explorer_profiles
    add constraint explorer_profiles_name_len
    check (char_length(display_name) <= 24);
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter table public.explorer_profiles
    add constraint explorer_profiles_speedrun_sane
    check (
      best_speedrun_ms is null
      or (best_speedrun_ms >= 8000 and best_speedrun_ms <= 3600000)
    );
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter table public.game_scores
    add constraint game_scores_score_sane
    check (score >= 0 and score <= 999999);
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter table public.game_scores
    add constraint game_scores_name_len
    check (char_length(trim(player_name)) between 1 and 24);
exception
  when duplicate_object then null;
end $$;

-- 2. Authenticated Admin Moderation RLS Policies
drop policy if exists "Admin delete speedrun_runs" on public.speedrun_runs;
create policy "Admin delete speedrun_runs"
  on public.speedrun_runs for delete to authenticated using (true);

drop policy if exists "Admin update speedrun_runs" on public.speedrun_runs;
create policy "Admin update speedrun_runs"
  on public.speedrun_runs for update to authenticated using (true) with check (true);

drop policy if exists "Admin delete guestbook" on public.guestbook;
create policy "Admin delete guestbook"
  on public.guestbook for delete to authenticated using (true);

drop policy if exists "Admin update guestbook" on public.guestbook;
create policy "Admin update guestbook"
  on public.guestbook for update to authenticated using (true) with check (true);

drop policy if exists "Admin delete explorer_profiles" on public.explorer_profiles;
create policy "Admin delete explorer_profiles"
  on public.explorer_profiles for delete to authenticated using (true);

drop policy if exists "Admin update room_world_state" on public.room_world_state;
create policy "Admin update room_world_state"
  on public.room_world_state for update to authenticated using (true) with check (true);

drop policy if exists "Admin delete game_scores" on public.game_scores;
create policy "Admin delete game_scores"
  on public.game_scores for delete to authenticated using (true);

-- 3. Performance Indexes for Admin Telemetry & Guestbook Wall
create index if not exists explorer_profiles_xp_idx
  on public.explorer_profiles (xp desc, updated_at desc);

create index if not exists guestbook_created_idx
  on public.guestbook (created_at desc);
