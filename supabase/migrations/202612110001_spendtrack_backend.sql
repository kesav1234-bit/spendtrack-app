create extension if not exists pgcrypto with schema extensions;

create table if not exists public.spendtrack_accounts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  username text not null unique,
  pin_hash text not null,
  failed_attempts integer not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  constraint spendtrack_accounts_username_format
    check (
      username ~ '^[a-z0-9._-]{3,24}$'
      or username ~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$'
    ),
  constraint spendtrack_accounts_name_length
    check (char_length(name) between 1 and 100)
);

alter table public.spendtrack_accounts
  drop constraint if exists spendtrack_accounts_username_format;

alter table public.spendtrack_accounts
  add constraint spendtrack_accounts_username_format
  check (
    username ~ '^[a-z0-9._-]{3,24}$'
    or username ~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$'
  );

create table if not exists public.spendtrack_sessions (
  token_hash text primary key,
  account_id uuid not null references public.spendtrack_accounts(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists spendtrack_sessions_account_id_idx
  on public.spendtrack_sessions(account_id);

create table if not exists public.spendtrack_finance_data (
  account_id uuid primary key references public.spendtrack_accounts(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  constraint spendtrack_finance_data_object check (jsonb_typeof(data) = 'object')
);

alter table public.spendtrack_accounts enable row level security;
alter table public.spendtrack_sessions enable row level security;
alter table public.spendtrack_finance_data enable row level security;

revoke all on public.spendtrack_accounts from anon, authenticated;
revoke all on public.spendtrack_sessions from anon, authenticated;
revoke all on public.spendtrack_finance_data from anon, authenticated;

create or replace function public.spendtrack_register(
  p_name text,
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
  v_name text := trim(p_name);
begin
  if v_name is null or char_length(v_name) not between 1 and 100 then
    raise exception 'Enter a name between 1 and 100 characters.';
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

  insert into public.spendtrack_accounts (name, username, pin_hash)
  values (v_name, v_username, extensions.crypt(p_pin, extensions.gen_salt('bf', 12)))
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
      'username', v_account.username,
      'createdAt', v_account.created_at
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
  where id = v_account.id;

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
      'username', v_account.username,
      'createdAt', v_account.created_at
    )
  );
end;
$$;

create or replace function public.spendtrack_load_data(p_session_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account_id uuid;
  v_data jsonb;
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

  select data into v_data
  from public.spendtrack_finance_data
  where account_id = v_account_id;
  return v_data;
end;
$$;

create or replace function public.spendtrack_save_data(p_session_token text, p_data jsonb)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account_id uuid;
begin
  if p_session_token is null or char_length(p_session_token) <> 64 then
    raise exception 'Session expired. Please log in again.';
  end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' then
    raise exception 'Finance data must be a JSON object.';
  end if;

  select account_id into v_account_id
  from public.spendtrack_sessions
  where token_hash = encode(extensions.digest(p_session_token, 'sha256'), 'hex')
    and expires_at > now();
  if not found then
    raise exception 'Session expired. Please log in again.';
  end if;

  insert into public.spendtrack_finance_data (account_id, data, updated_at)
  values (v_account_id, p_data, now())
  on conflict (account_id)
  do update set data = excluded.data, updated_at = excluded.updated_at;
  return true;
end;
$$;

create or replace function public.spendtrack_logout(p_session_token text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if p_session_token is null or char_length(p_session_token) <> 64 then
    return true;
  end if;
  delete from public.spendtrack_sessions
  where token_hash = encode(extensions.digest(p_session_token, 'sha256'), 'hex');
  return true;
end;
$$;

revoke all on function public.spendtrack_register(text, text, text, jsonb) from public;
revoke all on function public.spendtrack_login(text, text) from public;
revoke all on function public.spendtrack_load_data(text) from public;
revoke all on function public.spendtrack_save_data(text, jsonb) from public;
revoke all on function public.spendtrack_logout(text) from public;

grant execute on function public.spendtrack_register(text, text, text, jsonb) to anon, authenticated;
grant execute on function public.spendtrack_login(text, text) to anon, authenticated;
grant execute on function public.spendtrack_load_data(text) to anon, authenticated;
grant execute on function public.spendtrack_save_data(text, jsonb) to anon, authenticated;
grant execute on function public.spendtrack_logout(text) to anon, authenticated;
