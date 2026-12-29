-- Migração inicial: Frequência da Oficina de Informática | Casa Aliança
-- Compatível com PostgreSQL 15+ / Supabase.

create extension if not exists pgcrypto;

-- Schema privado para funções auxiliares SECURITY DEFINER e triggers,
-- evitando exposição automática via Data API (PostgREST).
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------------
-- 1. Perfis de acesso (ligados a auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  email text,
  role text not null check (role in ('admin', 'teacher')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 2. Professores
-- ---------------------------------------------------------------------------
create table public.teachers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  name text not null check (char_length(trim(name)) >= 2),
  email text not null unique check (char_length(trim(email)) >= 5),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 3. Períodos de curso (duração típica de 3 meses, podendo ser prorrogados)
-- ---------------------------------------------------------------------------
create table public.periods (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2),
  start_date date not null,
  end_date date not null,
  notes text,
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint periods_valid_range check (end_date >= start_date)
);

create index idx_periods_created_by on public.periods(created_by);

-- ---------------------------------------------------------------------------
-- 4. Turmas (1 professor, 1 período, 1 dia da semana, aula semanal de 1h)
-- ---------------------------------------------------------------------------
create table public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2),
  period_id uuid not null references public.periods(id) on delete restrict,
  teacher_id uuid not null references public.teachers(id) on delete restrict,
  weekday smallint not null check (weekday between 0 and 6),
  start_time time not null,
  duration_minutes smallint not null default 60 check (duration_minutes between 15 and 240),
  active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_classes_period_id on public.classes(period_id);
create index idx_classes_teacher_id on public.classes(teacher_id);
create index idx_classes_created_by on public.classes(created_by);

-- ---------------------------------------------------------------------------
-- 5. Alunos (9 a 17 anos, vinculados a uma turma durante o período)
-- ---------------------------------------------------------------------------
create table public.students (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2),
  age smallint not null check (age between 9 and 17),
  class_id uuid not null references public.classes(id) on delete restrict,
  active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_students_class_id on public.students(class_id);
create index idx_students_created_by on public.students(created_by);

-- ---------------------------------------------------------------------------
-- 6. Motivos padronizados de falta
-- ---------------------------------------------------------------------------
create table public.absence_reasons (
  code text primary key,
  label text not null,
  sort_order smallint not null,
  active boolean not null default true
);

insert into public.absence_reasons (code, label, sort_order) values
  ('doenca_consulta', 'Doença ou consulta médica', 1),
  ('falta_transporte', 'Falta de transporte', 2),
  ('compromisso_familiar', 'Compromisso familiar', 3),
  ('responsavel_indisponivel', 'Responsável indisponível para levar ou buscar', 4),
  ('conflito_escola_atividade', 'Conflito com escola ou outra atividade', 5),
  ('problema_horario', 'Problema de horário', 6),
  ('viagem_mudanca', 'Viagem ou mudança temporária', 7),
  ('sem_justificativa', 'Sem justificativa informada', 8),
  ('outro', 'Outro', 9);

-- ---------------------------------------------------------------------------
-- 7. Registros de frequência e histórico de alterações
-- ---------------------------------------------------------------------------
create table public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  lesson_date date not null,
  status text not null check (status in ('present', 'absent')),
  absence_reason_code text references public.absence_reasons(code),
  absence_note text,
  recorded_by uuid not null references public.profiles(id) on delete restrict,
  updated_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint attendance_unique_class_student_date unique (class_id, student_id, lesson_date),
  constraint attendance_reason_consistency check (
    (status = 'present' and absence_reason_code is null and absence_note is null)
    or
    (status = 'absent' and absence_reason_code is not null)
  )
);

create index idx_attendance_class_date on public.attendance_records(class_id, lesson_date);
create index idx_attendance_student_id on public.attendance_records(student_id);
create index idx_attendance_lesson_date on public.attendance_records(lesson_date);
create index idx_attendance_reason_code on public.attendance_records(absence_reason_code);
create index idx_attendance_recorded_by on public.attendance_records(recorded_by);
create index idx_attendance_updated_by on public.attendance_records(updated_by);

create table public.attendance_audit_logs (
  id uuid primary key default gen_random_uuid(),
  attendance_record_id uuid not null references public.attendance_records(id) on delete cascade,
  class_id uuid not null,
  student_id uuid not null,
  lesson_date date not null,
  action text not null check (action in ('created', 'updated')),
  previous_status text,
  new_status text not null,
  previous_reason_code text,
  new_reason_code text,
  previous_note text,
  new_note text,
  changed_by uuid references public.profiles(id) on delete set null,
  changed_by_name text,
  changed_at timestamptz not null default now()
);

create index idx_attendance_audit_record_id
  on public.attendance_audit_logs(attendance_record_id, changed_at desc);
create index idx_attendance_audit_changed_by on public.attendance_audit_logs(changed_by);

-- ---------------------------------------------------------------------------
-- 8. Funções auxiliares e triggers no schema privado
-- ---------------------------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

create trigger trg_teachers_updated_at
  before update on public.teachers
  for each row execute function private.set_updated_at();

create trigger trg_periods_updated_at
  before update on public.periods
  for each row execute function private.set_updated_at();

create trigger trg_classes_updated_at
  before update on public.classes
  for each row execute function private.set_updated_at();

create trigger trg_students_updated_at
  before update on public.students
  for each row execute function private.set_updated_at();

create or replace function private.before_write_attendance()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_class uuid;
  v_actor uuid;
begin
  v_actor := coalesce(auth.uid(), new.updated_by, new.recorded_by);

  if tg_op = 'INSERT' then
    select s.class_id into v_student_class
    from public.students s
    where s.id = new.student_id;

    if v_student_class is null or v_student_class <> new.class_id then
      raise exception 'O aluno não pertence à turma informada.';
    end if;

    new.recorded_by := v_actor;
    new.updated_by := v_actor;
    new.created_at := now();
    new.updated_at := now();
  else
    new.recorded_by := old.recorded_by;
    new.created_at := old.created_at;
    new.updated_by := v_actor;
    new.updated_at := now();
  end if;

  if new.status = 'present' then
    new.absence_reason_code := null;
    new.absence_note := null;
  else
    if new.absence_note is not null and trim(new.absence_note) = '' then
      new.absence_note := null;
    elsif new.absence_note is not null then
      new.absence_note := trim(new.absence_note);
    end if;
  end if;

  return new;
end;
$$;

create trigger trg_attendance_before_write
  before insert or update on public.attendance_records
  for each row execute function private.before_write_attendance();

create or replace function private.after_write_attendance_audit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_name text;
begin
  if tg_op = 'UPDATE'
     and old.status is not distinct from new.status
     and old.absence_reason_code is not distinct from new.absence_reason_code
     and old.absence_note is not distinct from new.absence_note then
    return new;
  end if;

  select p.full_name into v_actor_name
  from public.profiles p
  where p.id = new.updated_by;

  insert into public.attendance_audit_logs (
    attendance_record_id,
    class_id,
    student_id,
    lesson_date,
    action,
    previous_status,
    new_status,
    previous_reason_code,
    new_reason_code,
    previous_note,
    new_note,
    changed_by,
    changed_by_name,
    changed_at
  ) values (
    new.id,
    new.class_id,
    new.student_id,
    new.lesson_date,
    case when tg_op = 'INSERT' then 'created' else 'updated' end,
    case when tg_op = 'UPDATE' then old.status else null end,
    new.status,
    case when tg_op = 'UPDATE' then old.absence_reason_code else null end,
    new.absence_reason_code,
    case when tg_op = 'UPDATE' then old.absence_note else null end,
    new.absence_note,
    new.updated_by,
    v_actor_name,
    new.updated_at
  );

  return new;
end;
$$;

create trigger trg_attendance_after_write_audit
  after insert or update on public.attendance_records
  for each row execute function private.after_write_attendance_audit();

-- ---------------------------------------------------------------------------
-- 9. Funções auxiliares de autorização (privadas, não expostas na Data API)
-- ---------------------------------------------------------------------------
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
      and p.active = true
  );
$$;

create or replace function private.current_teacher_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select t.id
  from public.teachers t
  join public.profiles p on p.id = t.profile_id
  where p.id = auth.uid()
    and t.active = true
    and p.active = true
  limit 1;
$$;

create or replace function private.owns_class(target_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_admin() or exists (
    select 1
    from public.classes c
    where c.id = target_class_id
      and c.teacher_id = private.current_teacher_id()
  );
$$;

revoke all on all functions in schema private from public, anon;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.current_teacher_id() to authenticated;
grant execute on function private.owns_class(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 10. Permissões explícitas da Data API (somente usuários autenticados)
-- ---------------------------------------------------------------------------
revoke all on public.profiles from anon;
revoke all on public.teachers from anon;
revoke all on public.periods from anon;
revoke all on public.classes from anon;
revoke all on public.students from anon;
revoke all on public.absence_reasons from anon;
revoke all on public.attendance_records from anon;
revoke all on public.attendance_audit_logs from anon;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.teachers to authenticated;
grant select, insert, update, delete on public.periods to authenticated;
grant select, insert, update, delete on public.classes to authenticated;
grant select, insert, update, delete on public.students to authenticated;
grant select, insert, update, delete on public.absence_reasons to authenticated;
grant select, insert, update, delete on public.attendance_records to authenticated;
grant select on public.attendance_audit_logs to authenticated;

-- ---------------------------------------------------------------------------
-- 11. Row Level Security (RLS)
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.teachers enable row level security;
alter table public.periods enable row level security;
alter table public.classes enable row level security;
alter table public.students enable row level security;
alter table public.absence_reasons enable row level security;
alter table public.attendance_records enable row level security;
alter table public.attendance_audit_logs enable row level security;

-- profiles
create policy "profiles_select_self_or_admin"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

create policy "profiles_insert_admin"
  on public.profiles for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "profiles_update_admin"
  on public.profiles for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- absence_reasons (sem políticas duplicadas em SELECT)
create policy "absence_reasons_select_authenticated"
  on public.absence_reasons for select
  to authenticated
  using ((select auth.uid()) is not null);

create policy "absence_reasons_insert_admin"
  on public.absence_reasons for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "absence_reasons_update_admin"
  on public.absence_reasons for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "absence_reasons_delete_admin"
  on public.absence_reasons for delete
  to authenticated
  using ((select private.is_admin()));

-- teachers
create policy "teachers_select_own_or_admin"
  on public.teachers for select
  to authenticated
  using ((select private.is_admin()) or profile_id = (select auth.uid()));

create policy "teachers_insert_admin"
  on public.teachers for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "teachers_update_admin"
  on public.teachers for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "teachers_delete_admin"
  on public.teachers for delete
  to authenticated
  using ((select private.is_admin()));

-- periods
create policy "periods_select_authenticated"
  on public.periods for select
  to authenticated
  using ((select auth.uid()) is not null);

create policy "periods_insert_admin"
  on public.periods for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "periods_update_admin"
  on public.periods for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "periods_delete_admin"
  on public.periods for delete
  to authenticated
  using ((select private.is_admin()));

-- classes
create policy "classes_select_scoped"
  on public.classes for select
  to authenticated
  using ((select private.is_admin()) or teacher_id = (select private.current_teacher_id()));

create policy "classes_insert_scoped"
  on public.classes for insert
  to authenticated
  with check ((select private.is_admin()) or teacher_id = (select private.current_teacher_id()));

create policy "classes_update_scoped"
  on public.classes for update
  to authenticated
  using ((select private.is_admin()) or teacher_id = (select private.current_teacher_id()))
  with check ((select private.is_admin()) or teacher_id = (select private.current_teacher_id()));

create policy "classes_delete_scoped"
  on public.classes for delete
  to authenticated
  using ((select private.is_admin()) or teacher_id = (select private.current_teacher_id()));

-- students
create policy "students_select_scoped"
  on public.students for select
  to authenticated
  using (private.owns_class(class_id));

create policy "students_insert_scoped"
  on public.students for insert
  to authenticated
  with check (private.owns_class(class_id));

create policy "students_update_scoped"
  on public.students for update
  to authenticated
  using (private.owns_class(class_id))
  with check (private.owns_class(class_id));

create policy "students_delete_scoped"
  on public.students for delete
  to authenticated
  using (private.owns_class(class_id));

-- attendance_records
create policy "attendance_select_scoped"
  on public.attendance_records for select
  to authenticated
  using (private.owns_class(class_id));

create policy "attendance_insert_scoped"
  on public.attendance_records for insert
  to authenticated
  with check (private.owns_class(class_id));

create policy "attendance_update_scoped"
  on public.attendance_records for update
  to authenticated
  using (private.owns_class(class_id))
  with check (private.owns_class(class_id));

create policy "attendance_delete_scoped"
  on public.attendance_records for delete
  to authenticated
  using (private.owns_class(class_id));

-- attendance_audit_logs (somente leitura; inserção exclusivamente via trigger)
create policy "attendance_audit_select_scoped"
  on public.attendance_audit_logs for select
  to authenticated
  using (private.owns_class(class_id));
