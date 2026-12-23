-- The tables CampusArena started with.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  name text not null,
  college text not null,
  role text default 'player' check (role in ('player', 'host')),
  credits integer default 500,
  matches_played integer default 0,
  matches_won integer default 0,
  tournaments_played integer default 0,
  tournaments_won integer default 0,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.lobbies (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  game text not null,
  host_id uuid not null references public.profiles(id),
  bid_amount integer not null,
  max_players integer default 2,
  status text default 'open' constraint lobbies_status_check check (status in ('open', 'in_progress', 'completed', 'cancelled')),
  winner_id uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.lobby_players (
  lobby_id uuid not null references public.lobbies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text default 'waiting' check (status in ('waiting', 'ready', 'playing')),
  joined_at timestamptz not null default now(),
  primary key (lobby_id, user_id)
);

create table public.tournaments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  game text not null,
  format text not null,
  entry_fee integer not null,
  prize_pool integer not null,
  max_participants integer not null,
  status text default 'upcoming' constraint tournaments_status_check check (status in ('upcoming', 'live', 'completed')),
  start_date timestamptz not null,
  host_id uuid not null references public.profiles(id),
  winner_id uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.tournament_participants (
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  registered_at timestamptz not null default now(),
  primary key (tournament_id, user_id)
);

alter table public.profiles enable row level security;
alter table public.lobbies enable row level security;
alter table public.lobby_players enable row level security;
alter table public.tournaments enable row level security;
alter table public.tournament_participants enable row level security;

create function public.handle_new_user() returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email, name, college)
  values (new.id, new.email, new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'college');
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
