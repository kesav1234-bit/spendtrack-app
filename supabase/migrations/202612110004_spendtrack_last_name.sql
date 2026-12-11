alter table public.spendtrack_accounts
  add column if not exists last_name text not null default '';

alter table public.spendtrack_accounts
  drop constraint if exists spendtrack_accounts_last_name_length;

alter table public.spendtrack_accounts
  add constraint spendtrack_accounts_last_name_length
  check (char_length(last_name) <= 100);

drop function if exists public.spendtrack_register(text, text, text, jsonb);
drop function if exists public.spendtrack_update_profile(text, text, text);

create function public.spendtrack_register(
  p_first_name text,
  p_last_name text,
  p_username text,
  p_pin text,
  p_initial_data jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.spendtrack_accounts%rowtype;
  v_token text;
  v_username text := lower(trim(p_username));
  v_first_name text := trim(p_first_name);
  v_last_name text := coalesce(trim(p_last_name), '');
begin
  if v_first_name is null or char_length(v_first_name) not between 1 and 100 then
    raise exception 'Enter a first name between 1 and 100 characters.';
  end if;
  if char_length(v_last_name) > 100 then
    raise exception 'Last name must be 100 characters or fewer.';
  end if;
  if v_username is null or not (
    v_username ~ '^[a-z0-9._-]{3,24}$'
    or v_username ~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$'
  ) then
    raise exception 'Enter a 3–24 character username or a valid email address.';
  end if;
  if p_pin is null or p_pin !~ '^[0-9]{4}$' then
    raise exception 'PIN must contain exactly 4 digits.';
  end if;
  if p_initial_data is not null and jsonb_typeof(p_initial_data) <> 'object' then
    raise exception 'Initial finance data must be a JSON object.';
  end if;
  if exists (select 1 from public.spendtrack_accounts where username = v_username) then
    raise exception 'This username is already taken.';
  end if;

  insert into public.spendtrack_accounts (name, last_name, username, pin_hash)
  values (
    v_first_name,
    v_last_name,
    v_username,
    extensions.crypt(p_pin, extensions.gen_salt('bf', 12))
  )
  returning * into v_account;

  if p_initial_data is not null then
    insert into public.spendtrack_finance_data (account_id, data)
    values (v_account.id, p_initial_data);
  end if;

  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.spendtrack_sessions (token_hash, account_id, expires_at)
  values (
    encode(extensions.digest(v_token, 'sha256'), 'hex'),
    v_account.id,
    now() + interval '30 days'
  );

  return jsonb_build_object(
    'session_token', v_token,
    'user', jsonb_build_object(
      'id', v_account.id,
      'name', v_account.name,
      'lastName', v_account.last_name,
      'username', v_account.username,
      'createdAt', v_account.created_at,
      'avatarDataUrl', v_account.avatar_data_url
    )
  );
end;
$$;

create or replace function public.spendtrack_login(p_username text, p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.spendtrack_accounts%rowtype;
  v_token text;
  v_username text := lower(trim(p_username));
begin
  if p_pin is null or p_pin !~ '^[0-9]{4}$' or v_username is null or v_username = '' then
    return jsonb_build_object('error', 'Incorrect username or PIN.');
  end if;

  select * into v_account
  from public.spendtrack_accounts
  where username = v_username
  for update;

  if not found then
    return jsonb_build_object('error', 'Incorrect username or PIN.');
  end if;

  if v_account.locked_until is not null and v_account.locked_until > now() then
    return jsonb_build_object('error', 'Too many incorrect attempts. Try again after the temporary lock expires.');
  end if;

  if extensions.crypt(p_pin, v_account.pin_hash) <> v_account.pin_hash then
    update public.spendtrack_accounts
    set
      failed_attempts = case
        when locked_until is not null and locked_until <= now() then 1
        else failed_attempts + 1
      end,
      locked_until = case
        when (case
          when locked_until is not null and locked_until <= now() then 1
          else failed_attempts + 1
        end) >= 5 then now() + interval '15 minutes'
        else null
      end
    where id = v_account.id;
    return jsonb_build_object('error', 'Incorrect username or PIN.');
  end if;

  update public.spendtrack_accounts
  set failed_attempts = 0, locked_until = null
  where id = v_account.id
  returning * into v_account;

  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.spendtrack_sessions (token_hash, account_id, expires_at)
  values (
    encode(extensions.digest(v_token, 'sha256'), 'hex'),
    v_account.id,
    now() + interval '30 days'
  );

  return jsonb_build_object(
    'session_token', v_token,
    'user', jsonb_build_object(
      'id', v_account.id,
      'name', v_account.name,
      'lastName', v_account.last_name,
      'username', v_account.username,
      'createdAt', v_account.created_at,
      'avatarDataUrl', v_account.avatar_data_url
    )
  );
end;
$$;

create function public.spendtrack_update_profile(
  p_session_token text,
  p_first_name text,
  p_last_name text,
  p_username text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account_id uuid;
  v_account public.spendtrack_accounts%rowtype;
  v_first_name text := trim(p_first_name);
  v_last_name text := coalesce(trim(p_last_name), '');
  v_username text := lower(trim(p_username));
begin
  if p_session_token is null or char_length(p_session_token) <> 64 then
    raise exception 'Session expired. Please log in again.';
  end if;

  select account_id into v_account_id
  from public.spendtrack_sessions
  where token_hash = encode(extensions.digest(p_session_token, 'sha256'), 'hex')
    and expires_at > now();
  if not found then
    raise exception 'Session expired. Please log in again.';
  end if;

  if v_first_name is null or char_length(v_first_name) not between 1 and 100 then
    raise exception 'Enter a first name between 1 and 100 characters.';
  end if;
  if char_length(v_last_name) > 100 then
    raise exception 'Last name must be 100 characters or fewer.';
  end if;
  if v_username is null or not (
    v_username ~ '^[a-z0-9._-]{3,24}$'
    or v_username ~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$'
  ) then
    raise exception 'Enter a 3–24 character username or a valid email address.';
  end if;

  update public.spendtrack_accounts
  set name = v_first_name, last_name = v_last_name, username = v_username
  where id = v_account_id
  returning * into v_account;

  return jsonb_build_object(
    'id', v_account.id,
    'name', v_account.name,
    'lastName', v_account.last_name,
    'username', v_account.username,
    'createdAt', v_account.created_at,
    'avatarDataUrl', v_account.avatar_data_url
  );
exception
  when unique_violation then
    raise exception 'This email address or username is already in use.';
end;
$$;

create or replace function public.spendtrack_update_profile_photo(
  p_session_token text,
  p_avatar_data_url text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account_id uuid;
  v_account public.spendtrack_accounts%rowtype;
begin
  if p_session_token is null or char_length(p_session_token) <> 64 then
    raise exception 'Session expired. Please log in again.';
  end if;

  select account_id into v_account_id
  from public.spendtrack_sessions
  where token_hash = encode(extensions.digest(p_session_token, 'sha256'), 'hex')
    and expires_at > now();
  if not found then
    raise exception 'Session expired. Please log in again.';
  end if;

  if p_avatar_data_url is not null and (
    char_length(p_avatar_data_url) > 700000
    or p_avatar_data_url !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$'
  ) then
    raise exception 'Choose a valid compressed profile photo.';
  end if;

  update public.spendtrack_accounts
  set avatar_data_url = p_avatar_data_url
  where id = v_account_id
  returning * into v_account;

  return jsonb_build_object(
    'id', v_account.id,
    'name', v_account.name,
    'lastName', v_account.last_name,
    'username', v_account.username,
    'createdAt', v_account.created_at,
    'avatarDataUrl', v_account.avatar_data_url
  );
end;
$$;

revoke all on function public.spendtrack_register(text, text, text, text, jsonb) from public;
revoke all on function public.spendtrack_login(text, text) from public;
revoke all on function public.spendtrack_update_profile(text, text, text, text) from public;
revoke all on function public.spendtrack_update_profile_photo(text, text) from public;

grant execute on function public.spendtrack_register(text, text, text, text, jsonb) to anon, authenticated;
grant execute on function public.spendtrack_login(text, text) to anon, authenticated;
grant execute on function public.spendtrack_update_profile(text, text, text, text) to anon, authenticated;
grant execute on function public.spendtrack_update_profile_photo(text, text) to anon, authenticated;

notify pgrst, 'reload schema';
