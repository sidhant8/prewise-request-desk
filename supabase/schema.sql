create table if not exists public.users (
  id uuid primary key,
  role text not null check (role in ('Creator', 'Reviewer'))
);
create table if not exists public.requests (
  id uuid primary key,
  title text not null check (length(trim(title)) between 1 and 120),
  description text not null check (length(trim(description)) between 1 and 3000),
  status text not null default 'Draft' check (status in ('Draft', 'Submitted', 'Approved', 'Rejected', 'Cancelled')),
  "createdBy" uuid not null references public.users(id),
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
alter table public.users enable row level security;
alter table public.requests enable row level security;
-- The backend uses a server-only service credential; public roles have no policies.
grant select on public.users to service_role;
grant select, insert, update on public.requests to service_role;
create index if not exists requests_creator_idx on public.requests ("createdBy");
insert into public.users (id, role) values
('00000000-0000-4000-8000-000000000001', 'Creator'),
('00000000-0000-4000-8000-000000000002', 'Reviewer') on conflict do nothing;
