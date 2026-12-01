-- Pixel Dream Accounts: private image history and storage.
create table if not exists public.generated_images (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  prompt text not null check (char_length(prompt) between 1 and 1200),
  mode text not null check (mode in ('wallpaper', 'logo')),
  storage_path text not null unique,
  created_at timestamptz not null default now()
);
alter table public.generated_images enable row level security;
drop policy if exists "Users can read their own generated images" on public.generated_images;
create policy "Users can read their own generated images" on public.generated_images for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can insert their own generated images" on public.generated_images;
create policy "Users can insert their own generated images" on public.generated_images for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can delete their own generated images" on public.generated_images;
create policy "Users can delete their own generated images" on public.generated_images for delete to authenticated using (auth.uid() = user_id);
insert into storage.buckets (id, name, public) values ('pixel-dream-images', 'pixel-dream-images', false) on conflict (id) do nothing;
drop policy if exists "Users can read their own image files" on storage.objects;
create policy "Users can read their own image files" on storage.objects for select to authenticated using (bucket_id = 'pixel-dream-images' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users can upload their own image files" on storage.objects;
create policy "Users can upload their own image files" on storage.objects for insert to authenticated with check (bucket_id = 'pixel-dream-images' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users can delete their own image files" on storage.objects;
create policy "Users can delete their own image files" on storage.objects for delete to authenticated using (bucket_id = 'pixel-dream-images' and (storage.foldername(name))[1] = auth.uid()::text);
