create table if not exists public.spendtrack_email_change_requests (
  account_id uuid primary key references public.spendtrack_accounts(id) on delete cascade,
  old_email text not null,
  new_email text not null,
  code_hash text,
  attempts integer not null default 0,
  requested_at timestamptz not null default now(),
  expires_at timestamptz not null
);

alter table public.spendtrack_email_change_requests enable row level security;
revoke all on public.spendtrack_email_change_requests from public, anon, authenticated;

create or replace function public.spendtrack_update_profile(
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

  select * into v_account
  from public.spendtrack_accounts
  where id = v_account_id
  for update;

  if v_username is distinct from v_account.username then
    raise exception 'Email changes must be verified with a code sent to your current email.';
  end if;

  update public.spendtrack_accounts
  set name = v_first_name, last_name = v_last_name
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

create or replace function public.spendtrack_begin_email_change(
  p_session_token text,
  p_new_email text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account_id uuid;
  v_current_email text;
  v_new_email text := lower(trim(p_new_email));
  v_requested_at timestamptz;
  v_bytes bytea;
  v_random bigint;
  v_code text;
begin
  if p_session_token is null or char_length(p_session_token) <> 64 then
    raise exception 'Session expired. Please log in again.';
  end if;

  select s.account_id, a.username
  into v_account_id, v_current_email
  from public.spendtrack_sessions s
  join public.spendtrack_accounts a on a.id = s.account_id
  where s.token_hash = encode(extensions.digest(p_session_token, 'sha256'), 'hex')
    and s.expires_at > now()
  for update of a;
  if not found then
    raise exception 'Session expired. Please log in again.';
  end if;

  if v_current_email !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$' then
    raise exception 'This account does not have a registered email address to verify.';
  end if;
  if v_new_email is null or char_length(v_new_email) > 254 or
    v_new_email !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$' then
    raise exception 'Enter a valid email address.';
  end if;
  if v_new_email = v_current_email then
    raise exception 'Enter a different email address.';
  end if;
  if exists (
    select 1 from public.spendtrack_accounts where username = v_new_email
  ) then
    raise exception 'This email address is already in use.';
  end if;

  select requested_at into v_requested_at
  from public.spendtrack_email_change_requests
  where account_id = v_account_id
  for update;
  if found and v_requested_at > now() - interval '60 seconds' then
    raise exception 'Please wait a minute before requesting another code.';
  end if;

  v_bytes := extensions.gen_random_bytes(4);
  v_random :=
    get_byte(v_bytes, 0)::bigint * 16777216 +
    get_byte(v_bytes, 1)::bigint * 65536 +
    get_byte(v_bytes, 2)::bigint * 256 +
    get_byte(v_bytes, 3)::bigint;
  v_code := lpad((v_random % 10000)::text, 4, '0');

  insert into public.spendtrack_email_change_requests (
    account_id, old_email, new_email, code_hash, attempts, requested_at, expires_at
  )
  values (
    v_account_id,
    v_current_email,
    v_new_email,
    extensions.crypt(v_code, extensions.gen_salt('bf', 10)),
    0,
    now(),
    now() + interval '10 minutes'
  )
  on conflict (account_id) do update
  set
    old_email = excluded.old_email,
    new_email = excluded.new_email,
    code_hash = excluded.code_hash,
    attempts = 0,
    requested_at = excluded.requested_at,
    expires_at = excluded.expires_at;

  return jsonb_build_object('code', v_code, 'recipient', v_current_email);
end;
$$;

create or replace function public.spendtrack_confirm_email_change(
  p_session_token text,
  p_code text,
  p_first_name text,
  p_last_name text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account_id uuid;
  v_account public.spendtrack_accounts%rowtype;
  v_request public.spendtrack_email_change_requests%rowtype;
  v_first_name text := trim(p_first_name);
  v_last_name text := coalesce(trim(p_last_name), '');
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

  if p_code is null or p_code !~ '^[0-9]{4}$' then
    return jsonb_build_object('error', 'Enter the 4-digit verification code.');
  end if;
  if v_first_name is null or char_length(v_first_name) not between 1 and 100 then
    return jsonb_build_object('error', 'Enter a first name between 1 and 100 characters.');
  end if;
  if char_length(v_last_name) > 100 then
    return jsonb_build_object('error', 'Last name must be 100 characters or fewer.');
  end if;

  select * into v_account
  from public.spendtrack_accounts
  where id = v_account_id
  for update;

  select * into v_request
  from public.spendtrack_email_change_requests
  where account_id = v_account_id
  for update;
  if not found or v_request.code_hash is null or v_request.expires_at <= now() then
    return jsonb_build_object('error', 'This code has expired. Request a new one.');
  end if;
  if v_request.attempts >= 5 then
    update public.spendtrack_email_change_requests
    set code_hash = null
    where account_id = v_account_id;
    return jsonb_build_object('error', 'Too many incorrect codes. Request a new one.');
  end if;
  if v_request.old_email is distinct from v_account.username then
    update public.spendtrack_email_change_requests
    set code_hash = null
    where account_id = v_account_id;
    return jsonb_build_object('error', 'Your registered email has changed. Request a new code.');
  end if;
  if extensions.crypt(p_code, v_request.code_hash) <> v_request.code_hash then
    update public.spendtrack_email_change_requests
    set
      attempts = attempts + 1,
      code_hash = case when attempts + 1 >= 5 then null else code_hash end
    where account_id = v_account_id;
    return jsonb_build_object('error', 'Incorrect verification code.');
  end if;
  if exists (
    select 1
    from public.spendtrack_accounts
    where username = v_request.new_email and id <> v_account_id
  ) then
    update public.spendtrack_email_change_requests
    set code_hash = null
    where account_id = v_account_id;
    return jsonb_build_object('error', 'This email address is already in use.');
  end if;

  update public.spendtrack_accounts
  set name = v_first_name, last_name = v_last_name, username = v_request.new_email
  where id = v_account_id
  returning * into v_account;

  delete from public.spendtrack_email_change_requests
  where account_id = v_account_id;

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
    update public.spendtrack_email_change_requests
    set code_hash = null
    where account_id = v_account_id;
    return jsonb_build_object('error', 'This email address is already in use.');
end;
$$;

create or replace function public.spendtrack_cancel_email_change(p_session_token text)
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

  select account_id into v_account_id
  from public.spendtrack_sessions
  where token_hash = encode(extensions.digest(p_session_token, 'sha256'), 'hex')
    and expires_at > now();
  if not found then
    raise exception 'Session expired. Please log in again.';
  end if;

  update public.spendtrack_email_change_requests
  set code_hash = null, expires_at = now()
  where account_id = v_account_id;
  return true;
end;
$$;

revoke all on function public.spendtrack_update_profile(text, text, text, text) from public;
grant execute on function public.spendtrack_update_profile(text, text, text, text) to anon, authenticated;

revoke all on function public.spendtrack_begin_email_change(text, text) from public, anon, authenticated;
revoke all on function public.spendtrack_confirm_email_change(text, text, text, text) from public, anon, authenticated;
revoke all on function public.spendtrack_cancel_email_change(text) from public, anon, authenticated;
grant execute on function public.spendtrack_begin_email_change(text, text) to service_role;
grant execute on function public.spendtrack_confirm_email_change(text, text, text, text) to service_role;
grant execute on function public.spendtrack_cancel_email_change(text) to service_role;

notify pgrst, 'reload schema';
