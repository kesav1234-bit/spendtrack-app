import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { PublicUser } from '../types/auth';
import type { SpendTrackData } from '../types/finance';
import { createEmptyData } from '../constants/defaults';
import { getUserDataStorageKey } from './authStorage';
import { PROFILE_PHOTO_MAX_DATA_URL_LENGTH } from './profilePhoto';
import { STORAGE_KEY, validateAndNormalizeData } from './storage';

export const BACKEND_SESSION_STORAGE_KEY = 'spendtrack_backend_session_v1';
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase: SupabaseClient | null =
  supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

export interface BackendSession {
  token: string;
  user: PublicUser;
}

function getClient(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Backend is not configured. Copy .env.example to .env and add your Supabase project URL and anon key.'
    );
  }
  return supabase;
}

function parseBackendSession(value: unknown): BackendSession {
  if (!value || typeof value !== 'object') {
    throw new Error('The server returned an invalid sign-in response.');
  }
  const response = value as Record<string, unknown>;
  if (typeof response.error === 'string') {
    throw new Error(response.error);
  }
  const user = response.user;
  if (
    typeof response.session_token !== 'string' ||
    response.session_token.length === 0 ||
    !user
  ) {
    throw new Error('The server returned an invalid sign-in response.');
  }

  return {
    token: response.session_token,
    user: parseBackendUser(user),
  };
}

function parseStoredBackendSession(value: unknown): BackendSession {
  if (!value || typeof value !== 'object') {
    throw new Error('The stored sign-in session is invalid.');
  }
  const record = value as Record<string, unknown>;
  if (typeof record.token !== 'string' || record.token.length === 0) {
    throw new Error('The stored sign-in session is invalid.');
  }
  return {
    token: record.token,
    user: parseBackendUser(record.user),
  };
}

function parseBackendUser(value: unknown): PublicUser {
  if (!value || typeof value !== 'object') {
    throw new Error('The server returned an invalid user profile.');
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== 'string' ||
    typeof record.name !== 'string' ||
    typeof record.username !== 'string' ||
    typeof record.createdAt !== 'string'
  ) {
    throw new Error('The server returned an invalid user profile.');
  }
  const avatarDataUrl = record.avatarDataUrl ?? null;
  if (
    avatarDataUrl !== null &&
    (typeof avatarDataUrl !== 'string' ||
      avatarDataUrl.length > PROFILE_PHOTO_MAX_DATA_URL_LENGTH ||
      !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(avatarDataUrl))
  ) {
    throw new Error('The server returned an invalid profile photo.');
  }
  return {
    id: record.id,
    name: record.name,
    lastName: typeof record.lastName === 'string' ? record.lastName : '',
    username: record.username,
    createdAt: record.createdAt,
    avatarDataUrl,
  };
}

export function getBackendSession(): BackendSession | null {
  try {
    const raw = localStorage.getItem(BACKEND_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return parseStoredBackendSession(parsed);
  } catch {
    return null;
  }
}

function storeBackendSession(session: BackendSession): void {
  localStorage.setItem(BACKEND_SESSION_STORAGE_KEY, JSON.stringify(session));
}

export async function registerBackendAccount(params: {
  firstName: string;
  lastName: string;
  username: string;
  pin: string;
  importLegacyData: boolean;
}): Promise<BackendSession> {
  const initialData = params.importLegacyData ? loadLegacyFinanceData() : null;
  const { data, error } = await getClient().rpc('spendtrack_register', {
    p_first_name: params.firstName,
    p_last_name: params.lastName,
    p_username: params.username,
    p_pin: params.pin,
    p_initial_data: initialData,
  });
  if (error?.code === 'PGRST202') {
    throw new Error(
      'First and last name support is not enabled in Supabase yet. Apply the last-name migration and try again.'
    );
  }
  if (error) throw new Error(error.message);
  const session = parseBackendSession(data);
  storeBackendSession(session);
  return session;
}

export async function loginBackendAccount(username: string, pin: string): Promise<BackendSession> {
  const { data, error } = await getClient().rpc('spendtrack_login', {
    p_username: username,
    p_pin: pin,
  });
  if (error) throw new Error(error.message);
  const session = parseBackendSession(data);
  storeBackendSession(session);
  return session;
}

export async function updateBackendProfile(params: {
  firstName: string;
  lastName: string;
  username: string;
}): Promise<PublicUser> {
  const session = getBackendSession();
  if (!session) throw new Error('Your session has expired. Please log in again.');

  const { data, error } = await getClient().rpc('spendtrack_update_profile', {
    p_session_token: session.token,
    p_first_name: params.firstName,
    p_last_name: params.lastName,
    p_username: params.username,
  });
  if (error?.code === 'PGRST202') {
    throw new Error(
      'First and last name support is not enabled in Supabase yet. Apply the last-name migration and try again.'
    );
  }
  if (error) throw new Error(error.message);

  const user = parseBackendUser(data);
  storeBackendSession({ ...session, user });
  return user;
}

async function invokeEmailChangeFunction(
  session: BackendSession,
  body: Record<string, string>
): Promise<Record<string, unknown>> {
  const { data, error } = await getClient().functions.invoke<unknown>('spendtrack-email-change', {
    body: { ...body, sessionToken: session.token },
  });
  if (error) {
    if (error.context instanceof Response) {
      const responseBody: unknown = await error.context.clone().json().catch(() => null);
      if (
        responseBody &&
        typeof responseBody === 'object' &&
        'error' in responseBody &&
        typeof responseBody.error === 'string'
      ) {
        throw new Error(responseBody.error);
      }
    }
    throw new Error(error.message);
  }
  if (!data || typeof data !== 'object') {
    throw new Error('The server returned an invalid email verification response.');
  }
  const result = data as Record<string, unknown>;
  if (typeof result.error === 'string') throw new Error(result.error);
  return result;
}

export async function sendBackendEmailChangeCode(newEmail: string): Promise<string> {
  const session = getBackendSession();
  if (!session) throw new Error('Your session has expired. Please log in again.');

  const result = await invokeEmailChangeFunction(session, { action: 'send', newEmail });
  if (typeof result.destination !== 'string') {
    throw new Error('The server returned an invalid email verification response.');
  }
  return result.destination;
}

export async function confirmBackendEmailChange(params: {
  code: string;
  firstName: string;
  lastName: string;
}): Promise<PublicUser> {
  const session = getBackendSession();
  if (!session) throw new Error('Your session has expired. Please log in again.');

  const result = await invokeEmailChangeFunction(session, {
    action: 'verify',
    code: params.code,
    firstName: params.firstName,
    lastName: params.lastName,
  });
  const user = parseBackendUser(result.user);
  storeBackendSession({ ...session, user });
  return user;
}

export async function cancelBackendEmailChange(): Promise<void> {
  const session = getBackendSession();
  if (!session) throw new Error('Your session has expired. Please log in again.');

  const result = await invokeEmailChangeFunction(session, { action: 'cancel' });
  if (result.cancelled !== true) {
    throw new Error('The server could not cancel the email verification request.');
  }
}

export async function updateBackendProfilePhoto(
  avatarDataUrl: string | null
): Promise<PublicUser> {
  const session = getBackendSession();
  if (!session) throw new Error('Your session has expired. Please log in again.');

  const { data, error } = await getClient().rpc('spendtrack_update_profile_photo', {
    p_session_token: session.token,
    p_avatar_data_url: avatarDataUrl,
  });
  if (error?.code === 'PGRST202') {
    throw new Error(
      'Profile photo support is not enabled in Supabase yet. Apply the profile-photo migration and try again.'
    );
  }
  if (error) throw new Error(error.message);

  const user = parseBackendUser(data);
  storeBackendSession({ ...session, user });
  return user;
}

export function clearBackendSession(): void {
  localStorage.removeItem(BACKEND_SESSION_STORAGE_KEY);
}

export async function revokeBackendSession(): Promise<void> {
  const session = getBackendSession();
  if (!session) return;
  const { error } = await getClient().rpc('spendtrack_logout', {
    p_session_token: session.token,
  });
  if (error) throw new Error(error.message);
}

export async function loadBackendFinanceData(): Promise<SpendTrackData | null> {
  const session = getBackendSession();
  if (!session) throw new Error('Your session has expired. Please log in again.');
  const { data, error } = await getClient().rpc('spendtrack_load_data', {
    p_session_token: session.token,
  });
  if (error) throw new Error(error.message);
  if (data === null) return null;
  const validated = validateAndNormalizeData(data);
  if (!validated) throw new Error('The server returned invalid finance data.');
  return validated;
}

export async function saveBackendFinanceData(data: SpendTrackData): Promise<void> {
  const session = getBackendSession();
  if (!session) throw new Error('Your session has expired. Please log in again.');
  const { error } = await getClient().rpc('spendtrack_save_data', {
    p_session_token: session.token,
    p_data: data,
  });
  if (error) throw new Error(error.message);
}

function loadLegacyFinanceData(): SpendTrackData {
  const userKey = getUserDataStorageKey('legacy-guest');
  try {
    const userRaw = localStorage.getItem(userKey);
    if (userRaw) {
      const validated = validateAndNormalizeData(JSON.parse(userRaw));
      if (validated) return validated;
    }

    const legacyRaw = localStorage.getItem(STORAGE_KEY);
    if (legacyRaw) {
      const validated = validateAndNormalizeData(JSON.parse(legacyRaw));
      if (validated) return validated;
    }
  } catch {
    // Invalid local legacy data is not imported.
  }
  return createEmptyData();
}
