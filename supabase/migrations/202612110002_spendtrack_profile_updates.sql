create or replace function public.spendtrack_update_profile(
  p_session_token text,
  p_name text,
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
  v_name text := trim(p_name);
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

  if v_name is null or char_length(v_name) not between 1 and 100 then
    raise exception 'Enter a name between 1 and 100 characters.';
  end if;
  if v_username is null or not (
    v_username ~ '^[a-z0-9._-]{3,24}$'
    or v_username ~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$'
  ) then
    raise exception 'Enter a 3–24 character username or a valid email address.';
  end if;

  update public.spendtrack_accounts
  set name = v_name, username = v_username
  where id = v_account_id
  returning * into v_account;

  return jsonb_build_object(
    'id', v_account.id,
    'name', v_account.name,
    'username', v_account.username,
    'createdAt', v_account.created_at
  );
exception
  when unique_violation then
    raise exception 'This email address or username is already in use.';
end;
$$;

revoke all on function public.spendtrack_update_profile(text, text, text) from public;
grant execute on function public.spendtrack_update_profile(text, text, text) to anon, authenticated;
