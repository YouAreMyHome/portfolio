-- ============================================================================
-- The Dev's Pixel Room v4.1 — Explicit Data API Grants (Supabase Hardening)
-- Safe to re-run (100% idempotent).
-- ============================================================================

-- room_world_state (public read; authenticated admin update)
grant select on table public.room_world_state to anon;
grant select, update on table public.room_world_state to authenticated;
grant select, insert, update, delete on table public.room_world_state to service_role;

-- guestbook (public read/insert; authenticated admin update/delete)
grant select, insert on table public.guestbook to anon;
grant select, insert, update, delete on table public.guestbook to authenticated, service_role;

-- speedrun_runs (public read/insert; authenticated admin update/delete)
grant select, insert on table public.speedrun_runs to anon;
grant select, insert, update, delete on table public.speedrun_runs to authenticated, service_role;

-- explorer_profiles (public read/insert/update; authenticated admin delete)
grant select, insert, update on table public.explorer_profiles to anon;
grant select, insert, update, delete on table public.explorer_profiles to authenticated, service_role;

-- game_scores (public read/insert; authenticated admin delete)
grant select, insert on table public.game_scores to anon;
grant select, insert, delete on table public.game_scores to authenticated;
grant select, insert, update, delete on table public.game_scores to service_role;

-- community_photos (public read/insert; authenticated admin delete)
grant select, insert on table public.community_photos to anon;
grant select, insert, delete on table public.community_photos to authenticated;
grant select, insert, update, delete on table public.community_photos to service_role;

-- Sequences for identity / serial primary keys
grant usage, select on all sequences in schema public to anon, authenticated, service_role;

notify pgrst, 'reload schema';
