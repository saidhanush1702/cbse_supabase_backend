-- PROFILES
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text unique,
  role text not null check (role in ('student', 'teacher', 'techAdmin')),
  created_at timestamptz default now()
);

create index on public.profiles(email);

alter table public.profiles enable row level security;

-- RLS POLICIES
create policy "users read own profile"
on public.profiles
for select
using (auth.uid() = id);

create policy "users update own profile (no role change)"
on public.profiles
for update
using (auth.uid() = id)
with check (auth.uid() = id);

-- ADMIN CHECK FUNCTION
create or replace function public.is_tech_admin()
returns boolean
language sql
stable
security definer
set row_security = off
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'techAdmin'
  );
$$;

create policy "techAdmin read all profiles"
on public.profiles
for select
using (is_tech_admin());

-- AUTO CREATE PROFILE ON SIGNUP
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email, 'student');
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

create table public.questions (
  id text primary key,

  question text not null,
  options jsonb not null,

  correct_answer text not null,

  q_type text not null check (
    q_type in ('mcq','true_false','fill_blank','match','short','long','diagram')
  ),

  max_marks int not null default 1,

  subject text not null,
  grade text,
  chapter_number text,
  chapter_name text,

  explanation text,
  new_answer text,
  remarks text,

  program text,
  pdf_path text,
  pages jsonb,

  disabled boolean default false,

  chunk_id text,
  q_id text,

  created_by uuid references public.profiles(id),
  created_at timestamptz default now()
);

alter table public.questions enable row level security;

create policy "read active questions"
on public.questions
for select
using (disabled = false);

create policy "teachers insert questions"
on public.questions
for insert
with check (
  exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role in ('teacher','techAdmin')
  )
);

create policy "teachers update own questions"
on public.questions
for update
using (created_by = auth.uid())
with check (created_by = auth.uid());

create policy "techAdmin full access questions"
on public.questions
for all
using (is_tech_admin());

create table public.quizzes (
  id uuid primary key default gen_random_uuid(),

  title text not null,

  mode text not null check (
    mode in ('test','revision','multiplayer')
  ),

  question_selection text not null check (
    question_selection in ('auto','manual')
  ),

  subject text not null,
  grade text,
  chapter_number text,
  chapter_name text,

  difficulty text check (difficulty in ('easy','medium','hard')),

  total_questions int not null check (total_questions > 0),
  time_per_question int,

  created_by uuid not null references public.profiles(id),
  created_at timestamptz default now(),

  check (
    (mode = 'test' and question_selection = 'auto' and time_per_question = 120)
    or mode <> 'test'
  ),
  check (
    (mode = 'revision' and time_per_question is null)
    or mode <> 'revision'
  ),
  check (
    (mode = 'multiplayer' and question_selection = 'auto')
    or mode <> 'multiplayer'
  )
);

alter table public.quizzes enable row level security;

create policy "create test and revision quizzes"
on public.quizzes
for insert
with check (mode in ('test','revision'));

create policy "teachers admin multiplayer"
on public.quizzes
for insert
with check (
  mode <> 'multiplayer'
  or exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role in ('teacher','techAdmin')
  )
);

create policy "read quizzes"
on public.quizzes
for select
using (true);

-- QUIZ QUESTIONS
create table public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  question_id text not null references public.questions(id),
  position int,
  created_at timestamptz default now(),
  unique (quiz_id, question_id)
);

alter table public.quiz_questions enable row level security;

create policy "quiz question access"
on public.quiz_questions
for all
using (true);

create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),

  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,

  mode text not null check (
    mode in ('test','revision','multiplayer')
  ),

  started_at timestamptz default now(),
  completed_at timestamptz,

  total_questions int not null,
  attempted_questions int default 0,

  score int default 0,
  max_score int not null,

  status text not null default 'in_progress'
    check (status in ('in_progress','completed','abandoned')),

  unique (quiz_id, user_id)
);

create table public.attempt_answers (
  id uuid primary key default gen_random_uuid(),

  attempt_id uuid not null references public.quiz_attempts(id) on delete cascade,
  question_id text not null references public.questions(id),

  answer jsonb,
  is_correct boolean,
  marks_awarded int default 0,

  answered_at timestamptz default now(),

  unique (attempt_id, question_id)
);

alter table public.quiz_attempts enable row level security;
alter table public.attempt_answers enable row level security;

create policy "user start attempt"
on public.quiz_attempts
for insert
with check (user_id = auth.uid());

create policy "user read attempt"
on public.quiz_attempts
for select
using (user_id = auth.uid());

create policy "user update attempt"
on public.quiz_attempts
for update
using (user_id = auth.uid());

create policy "user submit answers"
on public.attempt_answers
for insert
with check (
  exists (
    select 1 from public.quiz_attempts
    where id = attempt_id
      and user_id = auth.uid()
  )
);

create policy "user read answers"
on public.attempt_answers
for select
using (
  exists (
    select 1 from public.quiz_attempts
    where id = attempt_id
      and user_id = auth.uid()
  )
);


create table public.multiplayer_lobbies (
  id uuid primary key default gen_random_uuid(),

  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  lobby_code text unique not null,

  host_id uuid not null references public.profiles(id),
  status text not null default 'waiting'
    check (status in ('waiting','started','ended')),

  started_at timestamptz,
  ended_at timestamptz,

  created_at timestamptz default now()
);

create table public.lobby_participants (
  lobby_id uuid references public.multiplayer_lobbies(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  joined_at timestamptz default now(),
  primary key (lobby_id, user_id)
);

alter table public.multiplayer_lobbies enable row level security;
alter table public.lobby_participants enable row level security;

create policy "teacher or admin create lobby"
on public.multiplayer_lobbies
for insert
with check (
  exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role in ('teacher','techAdmin')
  )
);

create policy "host read lobby"
on public.multiplayer_lobbies
for select
using (host_id = auth.uid());

create policy "participant read lobby"
on public.multiplayer_lobbies
for select
using (
  exists (
    select 1 from public.lobby_participants lp
    where lp.lobby_id = multiplayer_lobbies.id
      and lp.user_id = auth.uid()
  )
);

create policy "join lobby"
on public.lobby_participants
for insert
with check (user_id = auth.uid());

create policy "read lobby participants"
on public.lobby_participants
for select
using (user_id = auth.uid());