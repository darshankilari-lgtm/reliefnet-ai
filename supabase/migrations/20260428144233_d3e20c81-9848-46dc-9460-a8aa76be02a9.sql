-- Profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  mobile text,
  email text,
  points integer not null default 0,
  level integer not null default 1,
  badges text[] not null default '{}',
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles viewable by authenticated" on public.profiles for select to authenticated using (true);
create policy "users update own profile" on public.profiles for update to authenticated using (auth.uid() = id);
create policy "users insert own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);

-- Volunteers
create table public.volunteers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  skill text not null,
  lat double precision not null,
  lng double precision not null,
  phone text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.volunteers enable row level security;
create policy "volunteers viewable by authenticated" on public.volunteers for select to authenticated using (true);
create policy "authenticated insert volunteers" on public.volunteers for insert to authenticated with check (true);

-- Issues
create table public.issues (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null,
  image_url text,
  lat double precision not null,
  lng double precision not null,
  language text default 'en',
  problem_type text,
  severity text check (severity in ('High','Medium','Low')) default 'Medium',
  summary text,
  suggested_action text,
  required_volunteer text,
  status text not null default 'open' check (status in ('open','assigned','resolved','rejected')),
  trust_score integer not null default 50,
  verified boolean not null default false,
  assigned_volunteer_id uuid references public.volunteers(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.issues enable row level security;
create policy "issues viewable by authenticated" on public.issues for select to authenticated using (true);
create policy "users insert own issues" on public.issues for insert to authenticated with check (auth.uid() = user_id);
create policy "users update own issues" on public.issues for update to authenticated using (auth.uid() = user_id);

-- Notifications
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  volunteer_id uuid references public.volunteers(id) on delete cascade,
  issue_id uuid references public.issues(id) on delete cascade,
  channel text not null,
  message text not null,
  created_at timestamptz not null default now()
);
alter table public.notifications enable row level security;
create policy "notifications viewable by authenticated" on public.notifications for select to authenticated using (true);
create policy "authenticated insert notifications" on public.notifications for insert to authenticated with check (true);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, mobile)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email,'@',1)),
    new.email,
    new.raw_user_meta_data->>'mobile'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Realtime
alter table public.issues replica identity full;
alter publication supabase_realtime add table public.issues;

-- Storage bucket for issue images
insert into storage.buckets (id, name, public) values ('issue-images', 'issue-images', true);
create policy "public read issue images" on storage.objects for select using (bucket_id = 'issue-images');
create policy "auth upload issue images" on storage.objects for insert to authenticated with check (bucket_id = 'issue-images');

-- Seed volunteers around Hubli
insert into public.volunteers (name, skill, lat, lng, phone) values
  ('Ravi Kumar', 'sanitation', 15.3700, 75.1280, '+91-9000000001'),
  ('Anita Sharma', 'medical', 15.3590, 75.1190, '+91-9000000002'),
  ('Suresh Patil', 'electrical', 15.3650, 75.1300, '+91-9000000003'),
  ('Meera Joshi', 'water', 15.3680, 75.1180, '+91-9000000004'),
  ('Vikram Singh', 'roads', 15.3600, 75.1260, '+91-9000000005'),
  ('Lakshmi Rao', 'safety', 15.3720, 75.1220, '+91-9000000006'),
  ('Arjun Hegde', 'general', 15.3640, 75.1240, '+91-9000000007');