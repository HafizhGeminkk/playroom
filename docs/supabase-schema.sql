-- PostgreSQL / Supabase mapping of the Store interface in src/server/store.ts.
-- Not wired up: the running app uses FileStore (data/db.json). To switch, implement Store against these tables.
create table if not exists profiles (
  id text primary key,            -- 12 hex chars derived server-side from the browser token
  name text not null,
  avatar text not null default '',
  matches integer not null default 0,
  wins integer not null default 0,
  updated_at timestamptz not null default now()
);
create table if not exists matches (
  id bigint generated always as identity primary key,
  game_id text not null,
  played_at timestamptz not null default now()
);
create table if not exists match_players (
  match_id bigint not null references matches(id) on delete cascade,
  profile_id text not null references profiles(id),
  score integer not null,
  won boolean not null,
  primary key (match_id, profile_id)
);
create index if not exists match_players_profile on match_players(profile_id);
create index if not exists matches_game_time on matches(game_id, played_at desc);
-- Leaderboard (all time / weekly / per game):
--   select p.id, p.name, p.avatar, count(*) filter (where mp.won) as wins, count(*) as matches
--   from match_players mp join matches m on m.id = mp.match_id join profiles p on p.id = mp.profile_id
--   where ($1::text is null or m.game_id = $1) and ($2::timestamptz is null or m.played_at >= $2)
--   group by p.id order by wins desc, matches asc limit 50;
alter table profiles enable row level security;
alter table matches enable row level security;
alter table match_players enable row level security;
-- Only the server (service role) writes. Clients read through the server's REST endpoints.
