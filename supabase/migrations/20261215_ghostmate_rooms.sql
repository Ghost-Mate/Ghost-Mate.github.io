-- GhostMate's live room lobby. Room messages use Supabase Realtime Broadcast.
-- Invite-only room IDs are random UUID bearer links and are deliberately not inserted here.
create table if not exists public.ghostmate_rooms (
  id uuid primary key,
  host_name text not null default 'Guest',
  is_public boolean not null default true,
  status text not null default 'waiting' check (status in ('waiting', 'playing', 'finished')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

alter table public.ghostmate_rooms enable row level security;
grant select, insert on public.ghostmate_rooms to anon, authenticated;
grant update (status) on public.ghostmate_rooms to anon, authenticated;

drop policy if exists "browse active public GhostMate rooms" on public.ghostmate_rooms;
create policy "browse active public GhostMate rooms"
  on public.ghostmate_rooms for select to anon, authenticated
  using (is_public and status = 'waiting' and expires_at > now());

drop policy if exists "create short-lived public GhostMate rooms" on public.ghostmate_rooms;
create policy "create short-lived public GhostMate rooms"
  on public.ghostmate_rooms for insert to anon, authenticated
  with check (
    is_public and status = 'waiting'
    and expires_at > now()
    and expires_at <= now() + interval '2 hours'
    and char_length(host_name) between 1 and 24
  );

drop policy if exists "update active public GhostMate rooms" on public.ghostmate_rooms;
create policy "update active public GhostMate rooms"
  on public.ghostmate_rooms for update to anon, authenticated
  using (is_public and status in ('waiting', 'playing') and expires_at > now())
  with check (is_public and status in ('playing', 'finished') and expires_at > now());

create index if not exists ghostmate_rooms_lobby_idx
  on public.ghostmate_rooms (created_at desc)
  where is_public and status = 'waiting';

