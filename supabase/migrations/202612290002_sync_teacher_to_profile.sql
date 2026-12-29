-- Sincroniza automaticamente nome, e-mail e status ativo de teachers para profiles.

create or replace function private.sync_teacher_to_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.profile_id is null then
    return new;
  end if;

  if old.name is not distinct from new.name
     and old.email is not distinct from new.email
     and old.active is not distinct from new.active
     and old.profile_id is not distinct from new.profile_id then
    return new;
  end if;

  update public.profiles
  set full_name = new.name,
      email = new.email,
      active = new.active,
      updated_at = now()
  where id = new.profile_id;

  return new;
end;
$$;

revoke all on function private.sync_teacher_to_profile() from public, anon, authenticated;

create or replace trigger trg_teachers_sync_profile
  after update of name, email, active, profile_id on public.teachers
  for each row execute function private.sync_teacher_to_profile();
