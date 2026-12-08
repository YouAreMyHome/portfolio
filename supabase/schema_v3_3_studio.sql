-- ============================================================================
-- The Dev's Pixel Room v3.3 -> v4.5 — Creative Studio Themes & Community Photo Wall
-- Run this migration once inside Supabase Dashboard -> SQL Editor AFTER schema_v3_1_security.sql.
-- 100% idempotent (safe to re-run).
-- ============================================================================

-- 1. Creative Room Studio columns on explorer_profiles
alter table public.explorer_profiles
  add column if not exists wall_theme text not null default 'cream';

alter table public.explorer_profiles
  add column if not exists desk_led_theme text not null default 'indigo';

alter table public.explorer_profiles
  add column if not exists cat_theme text not null default 'tuxedo';

-- 2. Community Cloud Photo Wall (Polaroid uploads via Cloudinary)
create table if not exists public.community_photos (
  id bigint generated always as identity primary key,
  visitor_id text,
  author_name text not null default 'Explorer',
  image_url text not null,
  filter_id text not null default 'original',
  caption text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists community_photos_created_idx
  on public.community_photos (created_at desc);

-- 3. Input length & URL safety constraints (idempotent)
do $$
begin
  alter table public.community_photos
    add constraint community_photos_author_len
    check (char_length(trim(author_name)) between 1 and 24);
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter table public.community_photos
    add constraint community_photos_caption_len
    check (char_length(caption) <= 120);
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter table public.community_photos
    add constraint community_photos_url_https
    check (image_url ~ '^https://');
exception
  when duplicate_object then null;
end $$;

-- 4. Row Level Security & Admin Moderation Policies
alter table public.community_photos enable row level security;

drop policy if exists "Public read community_photos" on public.community_photos;
create policy "Public read community_photos"
  on public.community_photos for select using (true);

drop policy if exists "Public insert community_photos" on public.community_photos;
create policy "Public insert community_photos"
  on public.community_photos for insert with check (true);

drop policy if exists "Admin delete community_photos" on public.community_photos;
create policy "Admin delete community_photos"
  on public.community_photos for delete to authenticated using (true);
