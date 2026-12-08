-- ============================================================================
-- The Dev's Pixel Room v3.3 — Creative Room Studio & Community Cloud Photo Wall
-- Run this migration once inside Supabase Dashboard -> SQL Editor AFTER v3 + v3.1.
-- 100% idempotent (safe to re-run).
-- ============================================================================

-- 1. Persist Room Studio palette inside explorer_profiles
alter table public.explorer_profiles
  add column if not exists room_theme jsonb not null default '{}'::jsonb;

-- 2. Community Cloud Photo Wall (Cloudinary URL + metadata)
create table if not exists public.community_photos (
  id bigint generated always as identity primary key,
  visitor_id text,
  author_name text not null default 'Explorer',
  image_url text not null,
  filter_id text not null default 'original',
  caption text not null default '',
  created_at timestamptz not null default now()
);

do $$
begin
  alter table public.community_photos
    add constraint community_photos_url_len
    check (char_length(image_url) between 10 and 600);
exception
  when duplicate_object then null;
end $$;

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

create index if not exists community_photos_created_idx
  on public.community_photos (created_at desc);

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

do $$
begin
  alter publication supabase_realtime add table public.community_photos;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;
