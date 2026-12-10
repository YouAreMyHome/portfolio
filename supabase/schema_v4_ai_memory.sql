-- ============================================================================
-- The Dev's Pixel Room v4.6 — Dynamic AI Companion Memory & Persona Studio
-- Safe to re-run (100% idempotent).
-- ============================================================================

create table if not exists public.ai_companion_memory (
  id text primary key default 'default' check (id = 'default'),
  persona_name text not null default 'Pixel Room Companion'
    check (char_length(trim(persona_name)) between 1 and 80),
  tone_style text not null default 'friendly'
    check (tone_style in ('friendly', 'professional', 'playful', 'mentor')),
  owner_bio text not null default ''
    check (char_length(owner_bio) <= 4000),
  memory_notes text not null default ''
    check (char_length(memory_notes) <= 6000),
  custom_rules text not null default ''
    check (char_length(custom_rules) <= 2000),
  updated_at timestamptz not null default now()
);

alter table public.ai_companion_memory enable row level security;

drop policy if exists "Public read ai_companion_memory" on public.ai_companion_memory;
create policy "Public read ai_companion_memory"
  on public.ai_companion_memory for select
  to anon, authenticated
  using (true);

drop policy if exists "Admin insert ai_companion_memory" on public.ai_companion_memory;
create policy "Admin insert ai_companion_memory"
  on public.ai_companion_memory for insert
  to authenticated
  with check (id = 'default');

drop policy if exists "Admin update ai_companion_memory" on public.ai_companion_memory;
create policy "Admin update ai_companion_memory"
  on public.ai_companion_memory for update
  to authenticated
  using (id = 'default')
  with check (id = 'default');

insert into public.ai_companion_memory (
  id,
  persona_name,
  tone_style,
  owner_bio,
  memory_notes,
  custom_rules
)
values (
  'default',
  'Pixel Room Companion',
  'friendly',
  'Lê Trọng Nghĩa là Full-stack Developer tại TP.HCM (đã tốt nghiệp Cử nhân CNTT năm 2026, GPA 3.22), làm Freelance Full-stack từ 2023. Thế mạnh nổi bật là React, TypeScript, Next.js, Node.js, PostgreSQL, Three.js / React Three Fiber và 3 chứng chỉ SQL từ DataCamp.',
  '- Yêu thích xây dựng sản phẩm web có tính tương tác cao, trải nghiệm mượt và thẩm mỹ Warm Architectural Studio ấm áp thay vì giao diện phẳng nhàm chán.
- Đam mê vừa làm kỹ thuật Full-stack vừa chăm chút UI/UX chi tiết (pixel room 3D isometric, ban công đêm, máy đĩa than Lo-Fi, 5 game retro trên TV, Widow 11 Pro Max OS).
- Luôn hướng tới code sạch, tối ưu hiệu năng WebGL 60 FPS và sẵn sàng học công nghệ mới qua các dự án thực tế như SHN Gear và Hotel Booking Management System.',
  '- Xưng "mình", gọi khách truy cập là "bạn"; nói tự nhiên, thân thiện, súc tích và giữ đúng thông tin thực tế về Nghĩa.
- Nghĩa đã ra trường và hiện là Full-stack Developer; chỉ nhắc tới HUFLIT như một kỷ niệm thời đại học hoặc khi khách hỏi về học vấn, không giới thiệu Nghĩa là sinh viên đang theo học.
- Khi nhà tuyển dụng hỏi, nhấn mạnh tư duy giải quyết vấn đề, kỹ năng Full-stack và mời họ xem Quick-CV 2D hoặc chạy Tour 60s.'
)
on conflict (id) do nothing;

grant select on table public.ai_companion_memory to anon;
grant select, insert, update on table public.ai_companion_memory to authenticated;
grant select, insert, update, delete on table public.ai_companion_memory to service_role;
notify pgrst, 'reload schema';
