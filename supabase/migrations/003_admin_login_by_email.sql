-- Login de admin sem magic link.
-- O e-mail precisa existir em public.admin_emails. A função garante o usuário
-- no Auth e devolve uma senha de uso único, consumida na hora pelo cliente
-- em signInWithPassword. Assim o painel continua com JWT e as políticas de RLS.

create or replace function public.begin_admin_login(check_email text)
returns text
language plpgsql
security definer
set search_path = extensions, public, pg_catalog
as $$
declare
  normalized text;
  existing_id uuid;
  new_id uuid;
  one_time_password text;
  encrypted_pw text;
begin
  normalized := lower(btrim(coalesce(check_email, '')));

  if normalized !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Informe um e-mail válido.';
  end if;

  if not public.is_admin_email(normalized) then
    raise exception 'Este e-mail não está cadastrado como administrador.';
  end if;

  one_time_password := encode(gen_random_bytes(24), 'hex');
  encrypted_pw := crypt(one_time_password, gen_salt('bf'));

  select id
    into existing_id
  from auth.users
  where lower(email) = normalized
  limit 1;

  if existing_id is null then
    new_id := gen_random_uuid();

    begin
      insert into auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at,
        confirmation_token,
        email_change,
        email_change_token_new,
        recovery_token
      ) values (
        '00000000-0000-0000-0000-000000000000',
        new_id,
        'authenticated',
        'authenticated',
        normalized,
        encrypted_pw,
        now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{}'::jsonb,
        now(),
        now(),
        '',
        '',
        '',
        ''
      );

      insert into auth.identities (
        id,
        user_id,
        provider_id,
        identity_data,
        provider,
        last_sign_in_at,
        created_at,
        updated_at
      ) values (
        gen_random_uuid(),
        new_id,
        new_id::text,
        jsonb_build_object(
          'sub', new_id::text,
          'email', normalized,
          'email_verified', true,
          'phone_verified', false
        ),
        'email',
        now(),
        now(),
        now()
      );

      existing_id := new_id;
    exception
      when unique_violation then
        select id
          into existing_id
        from auth.users
        where lower(email) = normalized
        limit 1;
    end;
  end if;

  if existing_id is null then
    raise exception 'Não foi possível iniciar a sessão deste administrador.';
  end if;

  update auth.users
  set
    encrypted_password = encrypted_pw,
    email_confirmed_at = coalesce(email_confirmed_at, now()),
    updated_at = now()
  where id = existing_id;

  return one_time_password;
end;
$$;

revoke all on function public.begin_admin_login(text) from public;
grant execute on function public.begin_admin_login(text) to anon, authenticated;

notify pgrst, 'reload schema';
