-- Lure: database setup for the craftedbyv Supabase project.
-- Paste all of this into SQL Editor and press Run once.
-- Creates the shared profiles table (public) and Lure's own tables (schema "lure").
-- Every table has row-level security on. The browser can only read its own profile;
-- everything else goes through the Vercel API, which uses the secret service_role key.

-- ---------- Shared across all Crafted by V sites ----------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  nickname    text not null check (nickname ~ '^[A-Za-z0-9_]{3,16}$'),
  created_at  timestamptz not null default now()
);
create unique index if not exists profiles_nickname_unique on public.profiles (lower(nickname));
alter table public.profiles enable row level security;
drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select to authenticated using (id = auth.uid());
grant select on public.profiles to authenticated;
grant all on public.profiles to service_role;

-- ---------- Lure ----------
create schema if not exists lure;

create table if not exists lure.prompts (
  id          integer primary key,
  pack        text not null,
  prompt      text not null,
  trim_words  text,          -- words ignored at the end of an answer, e.g. "fish"
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists lure.answers (
  id          bigint generated always as identity primary key,
  prompt_id   integer not null references lure.prompts (id) on delete cascade,
  rank        integer not null,                   -- 0 = most common
  name        text not null,
  aliases     text,           -- other spellings, separated by |
  fiction     boolean not null default false,
  offensive   boolean not null default false,
  source      text not null default 'seed',       -- seed | review
  created_at  timestamptz not null default now(),
  unique (prompt_id, name)
);
create index if not exists answers_prompt on lure.answers (prompt_id, rank);

-- How often each listed answer is given (real rarity).
create table if not exists lure.answer_counts (
  answer_id   bigint primary key references lure.answers (id) on delete cascade,
  prompt_id   integer not null references lure.prompts (id) on delete cascade,
  times       integer not null default 0
);
create index if not exists answer_counts_prompt on lure.answer_counts (prompt_id);

-- Answers that were not on the list: one row per prompt + answer, with a counter.
create table if not exists lure.misses (
  id            bigint generated always as identity primary key,
  prompt_id     integer not null references lure.prompts (id) on delete cascade,
  answer        text not null,                    -- normalised text
  example       text not null,                    -- as a player typed it
  times         integer not null default 1,
  ai_verdict    text not null default 'unchecked' check (ai_verdict in ('unchecked','valid','invalid','error')),
  ai_fiction    boolean not null default false,
  ai_offensive  boolean not null default false,
  status        text not null default 'pending' check (status in ('pending','approved','rejected')),
  first_seen    timestamptz not null default now(),
  last_seen     timestamptz not null default now(),
  unique (prompt_id, answer)
);
create index if not exists misses_review on lure.misses (status, times desc);

-- One row per finished dive.
create table if not exists lure.dives (
  id          bigint generated always as identity primary key,
  user_id     uuid references auth.users (id) on delete set null,
  mode        text not null check (mode in ('daily','unlimited','pack','party')),
  day         integer,                            -- daily dive number
  pack        text,
  prompt_ids  integer[] not null,
  answers     jsonb not null,                     -- [{a, tier, pts}, ...]
  score       integer not null,
  created_at  timestamptz not null default now()
);
create index if not exists dives_daily on lure.dives (day, score) where mode = 'daily';
create index if not exists dives_user on lure.dives (user_id, created_at desc);

-- Approving a miss adds it to the answer list straight away.
create or replace function lure.approve_miss() returns trigger language plpgsql as $$
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then
    insert into lure.answers (prompt_id, rank, name, fiction, offensive, source)
    values (new.prompt_id,
            coalesce((select max(rank) + 1 from lure.answers where prompt_id = new.prompt_id), 0),
            new.answer, new.ai_fiction, new.ai_offensive, 'review')
    on conflict (prompt_id, name) do nothing;
  end if;
  return new;
end $$;
drop trigger if exists misses_approve on lure.misses;
create trigger misses_approve after update of status on lure.misses
  for each row execute function lure.approve_miss();

-- Counters the API calls; adding 1 in the database avoids lost updates.
create or replace function lure.log_miss(p_prompt integer, p_answer text, p_example text)
returns lure.misses language sql as $$
  insert into lure.misses (prompt_id, answer, example) values (p_prompt, p_answer, p_example)
  on conflict (prompt_id, answer) do update set times = lure.misses.times + 1, last_seen = now()
  returning *;
$$;
create or replace function lure.count_answer(p_answer bigint) returns void language sql as $$
  insert into lure.answer_counts (answer_id, prompt_id, times)
  select id, prompt_id, 1 from lure.answers where id = p_answer
  on conflict (answer_id) do update set times = lure.answer_counts.times + 1;
$$;

-- Lock everything down: only the API's service_role may touch Lure.
alter table lure.prompts       enable row level security;
alter table lure.answers       enable row level security;
alter table lure.answer_counts enable row level security;
alter table lure.misses        enable row level security;
alter table lure.dives         enable row level security;
revoke all on schema lure from anon, authenticated, public;
revoke all on all tables in schema lure from anon, authenticated, public;
revoke all on all functions in schema lure from anon, authenticated, public;
grant usage on schema lure to service_role;
grant all on all tables in schema lure to service_role;
grant all on all sequences in schema lure to service_role;
grant execute on all functions in schema lure to service_role;
alter default privileges in schema lure revoke all on tables from anon, authenticated, public;
alter default privileges in schema lure revoke all on functions from anon, authenticated, public;
alter default privileges in schema lure grant all on tables to service_role;
alter default privileges in schema lure grant execute on functions to service_role;

-- Done. Next: Project Settings > Data API > Exposed schemas: add "lure", then import the CSVs.
