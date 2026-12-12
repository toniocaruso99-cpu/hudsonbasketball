-- Game Report: post-game reports from referees to their assigners / league.
-- A SEPARATE product that is only hosted here as a sample. Everything it owns is prefixed gr_
-- and nothing references KaizenReps tables, so it can move to its own project unchanged.
-- Access is server-only (service role): RLS is on with no policies, and anon/authenticated get nothing.

create table if not exists public.gr_leagues (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  name        text not null,
  short_name  text not null,
  intro       text not null default '',
  created_at  timestamptz not null default now()
);

create table if not exists public.gr_games (
  id          uuid primary key default gen_random_uuid(),
  league_id   uuid not null references public.gr_leagues (id) on delete cascade,
  game_date   date not null,
  tip_time    text not null default '',
  home_team   text not null,
  away_team   text not null,
  level       text not null default 'Varsity',
  created_at  timestamptz not null default now()
);
create index if not exists gr_games_league_date_idx on public.gr_games (league_id, game_date desc);

create table if not exists public.gr_reports (
  id               uuid primary key default gen_random_uuid(),
  league_id        uuid not null references public.gr_leagues (id) on delete cascade,
  game_id          uuid references public.gr_games (id) on delete set null,
  -- Copied from the game (or typed for a game that isn't listed) so a report stands on its own.
  game_date        date not null,
  tip_time         text not null default '',
  home_team        text not null,
  away_team        text not null,
  referee_name     text not null,
  referee_email    text not null,
  rating_coaches   smallint not null check (rating_coaches between 1 and 5),
  rating_players   smallint not null check (rating_players between 1 and 5),
  rating_table     smallint not null check (rating_table between 1 and 5),
  rating_site      smallint not null check (rating_site between 1 and 5),
  -- What the referee said or typed, before it was organised.
  raw_notes        text not null default '',
  -- [{ "type": "ejection|technical|fan_control|delay_of_game|injury|security|other", "description": "...", "severity": "low|medium|high" }]
  incidents        jsonb not null default '[]'::jsonb check (jsonb_typeof(incidents) = 'array'),
  site_manager     text not null default '',
  -- { "access": "private|shared|unknown", "locked": true|false|null, "adequate": true|false|null, "notes": "..." }
  locker_room      jsonb not null default '{}'::jsonb check (jsonb_typeof(locker_room) = 'object'),
  -- { "escorted": true|false|null, "needed": true|false|null, "notes": "..." }
  escort           jsonb not null default '{}'::jsonb check (jsonb_typeof(escort) = 'object'),
  board_summary    text not null default '',
  community_notes  text not null default '',
  -- [{ "level": "high|medium", "reason": "..." }] computed on the server when the report is saved.
  flags            jsonb not null default '[]'::jsonb check (jsonb_typeof(flags) = 'array'),
  flags_resolved   boolean not null default false,
  ai_organized     boolean not null default false,
  is_sample        boolean not null default false,
  created_at       timestamptz not null default now()
);
create index if not exists gr_reports_league_date_idx on public.gr_reports (league_id, game_date desc);

alter table public.gr_leagues enable row level security;
alter table public.gr_games   enable row level security;
alter table public.gr_reports enable row level security;
revoke all on public.gr_leagues, public.gr_games, public.gr_reports from anon, authenticated;

-- Sample league and schedule (HCIAL varsity) so the sample can be tried right away.
insert into public.gr_leagues (slug, name, short_name, intro)
values (
  'hcial',
  'HCIAL Varsity Basketball',
  'HCIAL',
  'We (Dan & Paolo) want to set a higher standard for our referees while building a trusting & professional relationship with the schools we work for. You have a voice and we care for our staff. Tell us how your game went: the good and the bad.'
)
on conflict (slug) do nothing;

with l as (select id from public.gr_leagues where slug = 'hcial')
insert into public.gr_games (league_id, game_date, tip_time, home_team, away_team)
select l.id, g.d::date, g.t, g.h, g.a
from l, (values
  ('2026-11-20', '7:00 PM', 'St. Mary''s', 'Riverside Prep'),
  ('2026-11-21', '6:30 PM', 'Northfield Academy', 'Holy Cross'),
  ('2026-11-24', '7:00 PM', 'Riverside Prep', 'Lakeview Christian'),
  ('2026-11-26', '5:30 PM', 'Holy Cross', 'St. Mary''s'),
  ('2026-11-28', '7:00 PM', 'Lakeview Christian', 'Northfield Academy'),
  ('2026-12-02', '7:00 PM', 'St. Mary''s', 'Northfield Academy'),
  ('2026-12-04', '6:00 PM', 'Riverside Prep', 'Holy Cross'),
  ('2026-12-06', '7:30 PM', 'Lakeview Christian', 'St. Mary''s'),
  ('2026-12-09', '7:00 PM', 'Northfield Academy', 'Riverside Prep'),
  ('2026-12-10', '6:30 PM', 'Holy Cross', 'Lakeview Christian'),
  ('2026-12-11', '7:00 PM', 'St. Mary''s', 'Holy Cross'),
  ('2026-12-12', '7:00 PM', 'Riverside Prep', 'Northfield Academy'),
  ('2026-12-13', '1:00 PM', 'Lakeview Christian', 'Holy Cross')
) as g(d, t, h, a)
where not exists (select 1 from public.gr_games x where x.league_id = l.id);

-- Sample reports (is_sample = true; delete them with: delete from public.gr_reports where is_sample).
with l as (select id from public.gr_leagues where slug = 'hcial')
insert into public.gr_reports (
  league_id, game_id, game_date, tip_time, home_team, away_team, referee_name, referee_email,
  rating_coaches, rating_players, rating_table, rating_site,
  raw_notes, incidents, site_manager, locker_room, escort, board_summary, community_notes, flags, ai_organized, is_sample
)
select l.id, g.id, g.game_date, g.tip_time, g.home_team, g.away_team, r.name, r.email,
       r.rc, r.rp, r.rt, r.rs, r.raw, r.inc::jsonb, r.sm, r.lr::jsonb, r.es::jsonb, r.bs, r.cn, r.fl::jsonb, true, true
from l
join (values
  ('2026-11-20', 'Sample Ref A', 'ref.a@example.com', 4, 4, 3, 4,
   'Clean game. Clock operator was slow on a couple of restarts. AD met us at the door and walked us out.',
   '[]', 'AD met the crew on arrival and checked in at halftime.',
   '{"access":"private","locked":true,"adequate":true,"notes":"Visiting team locker room next door, but ours was locked."}',
   '{"escorted":true,"needed":false,"notes":"AD walked us out."}',
   'Well-run site. Table crew needs a refresher on clock starts after a made free throw.',
   'St. Mary''s clock operator is slow on restarts: talk to the table in pre-game.', '[]'),
  ('2026-11-21', 'Sample Ref B', 'ref.b@example.com', 2, 3, 4, 2,
   'Holy Cross head coach got a technical in the third quarter for leaving the box after repeated warnings. Northfield student section chanting at a player, no admin around, we had to stop the game to find someone. Locker room was a classroom with students walking through. Nobody walked us out and the parking lot was tense.',
   '[{"type":"technical","description":"Holy Cross head coach: technical foul in Q3 after repeated warnings for leaving the coaching box.","severity":"medium"},{"type":"fan_control","description":"Northfield student section chanted at a visiting player; game stopped to find an administrator.","severity":"high"}]',
   'No game manager visible. Crew had to stop play to find someone for the student section.',
   '{"access":"shared","locked":false,"adequate":false,"notes":"Classroom used as locker room; students walked through."}',
   '{"escorted":false,"needed":true,"notes":"Nobody walked the crew out; parking lot was tense."}',
   'Northfield needs a visible game manager and a plan for the student section. Escort the crew after games.',
   'Northfield: no site manager in sight, bring your bag to the bench. Holy Cross head coach will test the box early.',
   '[{"level":"high","reason":"Fan control incident (high severity)"},{"level":"high","reason":"No escort, and the referee felt one was needed"},{"level":"medium","reason":"Locker room was not private"},{"level":"medium","reason":"Coaches rated 2 of 5"},{"level":"medium","reason":"Site management rated 2 of 5"}]'),
  ('2026-11-24', 'Sample Ref C', 'ref.c@example.com', 5, 5, 4, 5,
   'Great atmosphere, both coaches were professional. Site manager brought water and towels.',
   '[]', 'Site manager was excellent: water, towels, and checked on the crew at every break.',
   '{"access":"private","locked":true,"adequate":true,"notes":""}',
   '{"escorted":true,"needed":false,"notes":""}',
   'Model site. Worth sharing as an example with other schools.', 'Riverside Prep is a great site. Parking behind the gym.', '[]'),
  ('2026-11-26', 'Sample Ref A', 'ref.a@example.com', 3, 2, 4, 3,
   'Lots of trash talk between players, issued two player technicals. One St. Mary''s player ejected for a flagrant 2 in the fourth.',
   '[{"type":"ejection","description":"St. Mary''s player ejected for a flagrant 2 foul in Q4.","severity":"high"},{"type":"technical","description":"Two player technicals for taunting.","severity":"medium"}]',
   'Game manager present but stayed in the office.',
   '{"access":"private","locked":false,"adequate":true,"notes":"Not locked during the game."}',
   '{"escorted":true,"needed":true,"notes":"Asked for an escort after the ejection; given."}',
   'Rivalry game ran hot. Recommend extra admin presence for the rematch.',
   'Holy Cross vs St. Mary''s is a rivalry: set the tone early on taunting.',
   '[{"level":"high","reason":"Player ejection"},{"level":"medium","reason":"Players rated 2 of 5"}]'),
  ('2026-12-02', 'Sample Ref D', 'ref.d@example.com', 4, 4, 2, 4,
   'Shot clock went dark twice, table had no backup plan. Otherwise smooth.',
   '[{"type":"delay_of_game","description":"Shot clock failed twice; about 6 minutes lost.","severity":"low"}]',
   'AD helpful once found; fixed the shot clock at halftime.',
   '{"access":"private","locked":true,"adequate":true,"notes":""}',
   '{"escorted":false,"needed":false,"notes":""}',
   'St. Mary''s shot clock unreliable: needs repair or a manual backup at the table.',
   'St. Mary''s shot clock fails: confirm the backup procedure with the table before tip.',
   '[{"level":"medium","reason":"Table personnel rated 2 of 5"}]')
) as r(d, name, email, rc, rp, rt, rs, raw, inc, sm, lr, es, bs, cn, fl) on true
join public.gr_games g on g.league_id = l.id and g.game_date = r.d::date
where not exists (select 1 from public.gr_reports x where x.league_id = l.id and x.is_sample);
