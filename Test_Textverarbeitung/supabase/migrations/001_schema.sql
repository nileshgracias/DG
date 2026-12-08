begin;
create table public.teachers (
 id uuid primary key references auth.users(id) on delete cascade
);
create table public.exams (
 id uuid primary key default gen_random_uuid(),
 teacher_id uuid not null references public.teachers(id),
 title text not null,
 tasks jsonb not null default '{}'::jsonb,
 initial_document jsonb not null default '{}'::jsonb,
 duration_seconds integer not null default 1200 check(duration_seconds between 60 and 10800),
 orange_seconds integer not null default 300,
 red_seconds integer not null default 120,
 check(red_seconds >= 0 and orange_seconds >= red_seconds and orange_seconds <= duration_seconds)
);
create table public.exam_sessions (
 id uuid primary key default gen_random_uuid(),
 exam_id uuid not null references public.exams(id),
 class_name text not null,
 status text not null default 'waiting' check(status in ('waiting','running','paused','closed')),
 started_at timestamptz,
 deadline timestamptz,
 paused_at timestamptz,
 created_at timestamptz not null default now()
);
create table public.participants (
 id uuid primary key default gen_random_uuid(),
 session_id uuid not null references public.exam_sessions(id),
 user_id uuid not null references auth.users(id),
 student_name text not null check(length(student_name) between 1 and 120),
 class_name text not null check(length(class_name) between 1 and 30),
 exam_date date not null,
 extra_seconds integer not null default 0 check(extra_seconds between 0 and 10800),
 unique(session_id,user_id)
);
create table public.submissions (
 participant_id uuid primary key references public.participants(id),
 document jsonb not null default '{}'::jsonb,
 layout jsonb not null default '{}'::jsonb,
 revision bigint not null default 0,
 saved_at timestamptz not null default now(),
 submitted_at timestamptz
);
create table public.audit_log (
 id bigint generated always as identity primary key,
 session_id uuid not null references public.exam_sessions(id),
 actor_id uuid references auth.users(id),
 action text not null,
 details jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
alter table public.teachers enable row level security;
alter table public.exams enable row level security;
alter table public.exam_sessions enable row level security;
alter table public.participants enable row level security;
alter table public.submissions enable row level security;
alter table public.audit_log enable row level security;
revoke all on public.teachers,public.exams,public.exam_sessions,public.participants,public.submissions,public.audit_log from anon,authenticated;
-- Deny by default until scoped RPCs and policies are implemented and tested.
commit;
