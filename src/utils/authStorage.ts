import { createEmptyData } from '../constants/defaults';
import type { AuthRegistry, PublicUser, UserAccount } from '../types/auth';
import type { SpendTrackData } from '../types/finance';
import { STORAGE_KEY as LEGACY_STORAGE_KEY, validateAndNormalizeData } from './storage';

export const AUTH_STORAGE_KEY = 'spendtrack_auth_v1';
export const USER_DATA_PREFIX = 'spendtrack_user_data_v1_';

export function getUserDataStorageKey(userId: string): string {
  return `${USER_DATA_PREFIX}${userId}`;
}

export function toPublicUser(user: UserAccount): PublicUser {
  return {
    id: user.id,
    name: user.name,
    lastName: typeof user.lastName === 'string' ? user.lastName : '',
    username: user.username,
    createdAt: user.createdAt,
    avatarDataUrl: null,
  };
}

export function loadAuthRegistry(): AuthRegistry {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return { version: 1, users: [], activeUserId: null };
    const parsed = JSON.parse(raw) as Partial<AuthRegistry>;
    const users = Array.isArray(parsed.users)
      ? parsed.users.filter(
          (u): u is UserAccount =>
            Boolean(u) &&
            typeof u.id === 'string' &&
            typeof u.name === 'string' &&
            (u.lastName === undefined || typeof u.lastName === 'string') &&
            typeof u.username === 'string' &&
            typeof u.passwordHash === 'string' &&
            typeof u.salt === 'string'
        )
      : [];
    const activeUserId =
      typeof parsed.activeUserId === 'string' && users.some((u) => u.id === parsed.activeUserId)
        ? parsed.activeUserId
        : null;
    return { version: 1, users, activeUserId };
  } catch {
    return { version: 1, users: [], activeUserId: null };
  }
}

export function saveAuthRegistry(registry: AuthRegistry): void {
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(registry));
  } catch {
    // ignore quota errors
  }
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash for environments without WebCrypto subtle
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv-${(hash >>> 0).toString(16)}`;
}

export function hasLegacyGuestData(): boolean {
  try {
    const guestData = loadUserSpendTrackData('legacy-guest');
    if (guestData.transactions.length > 0 || guestData.investments.length > 0) return true;

    const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return false;
    const validated = validateAndNormalizeData(JSON.parse(raw));
    if (!validated) return false;
    return validated.transactions.length > 0 || validated.investments.length > 0;
  } catch {
    return false;
  }
}

export function loadUserSpendTrackData(userId: string): SpendTrackData {
  try {
    const raw = localStorage.getItem(getUserDataStorageKey(userId));
    if (!raw) return createEmptyData();
    const validated = validateAndNormalizeData(JSON.parse(raw));
    return validated ?? createEmptyData();
  } catch {
    return createEmptyData();
  }
}

export function saveUserSpendTrackData(userId: string, data: SpendTrackData): boolean {
  try {
    localStorage.setItem(getUserDataStorageKey(userId), JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export async function registerUserAccount(params: {
  name: string;
  lastName?: string;
  username: string;
  password: string;
  importLegacyData?: boolean;
}): Promise<{ ok: true; user: PublicUser; registry: AuthRegistry } | { ok: false; error: string }> {
  const trimmedName = params.name.trim();
  const trimmedLastName = params.lastName?.trim() ?? '';
  const normalizedUsername = params.username.trim().toLowerCase();

  if (!trimmedName) return { ok: false, error: 'Please enter your first name.' };
  if (trimmedLastName.length > 100) {
    return { ok: false, error: 'Last name must be 100 characters or fewer.' };
  }
  if (!normalizedUsername || !/^[a-z0-9._-]{3,24}$/.test(normalizedUsername)) {
    return {
      ok: false,
      error: 'Username must be 3–24 characters (letters, numbers, ".", "_", or "-").',
    };
  }
  if (params.password.length < 4) {
    return { ok: false, error: 'Password must be at least 4 characters long.' };
  }

  const registry = loadAuthRegistry();
  if (registry.users.some((u) => u.username === normalizedUsername)) {
    return { ok: false, error: 'This username is already taken. Try signing in or pick another.' };
  }

  const id = crypto.randomUUID();
  const salt = crypto.randomUUID();
  const passwordHash = await hashPassword(params.password, salt);

  const newUser: UserAccount = {
    id,
    name: trimmedName,
    lastName: trimmedLastName,
    username: normalizedUsername,
    passwordHash,
    salt,
    createdAt: new Date().toISOString(),
  };

  // Initialize isolated user data (optionally importing legacy single-user data once)
  let initialData = createEmptyData();
  if (params.importLegacyData) {
    try {
      const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const validated = validateAndNormalizeData(JSON.parse(legacyRaw));
        if (validated) {
          initialData = validated;
        }
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      }
    } catch {
      // keep empty data on error
    }
  }
  saveUserSpendTrackData(id, initialData);

  const nextRegistry: AuthRegistry = {
    version: 1,
    users: [...registry.users, newUser],
    activeUserId: id,
  };
  saveAuthRegistry(nextRegistry);

  return { ok: true, user: toPublicUser(newUser), registry: nextRegistry };
}

export async function loginUserAccount(params: {
  username: string;
  password: string;
}): Promise<{ ok: true; user: PublicUser; registry: AuthRegistry } | { ok: false; error: string }> {
  const normalizedUsername = params.username.trim().toLowerCase();
  if (!normalizedUsername || !params.password) {
    return { ok: false, error: 'Please enter both username and password.' };
  }

  const registry = loadAuthRegistry();
  const matched = registry.users.find((u) => u.username === normalizedUsername);
  if (!matched) {
    return { ok: false, error: 'Incorrect username or password.' };
  }

  const candidateHash = await hashPassword(params.password, matched.salt);
  if (candidateHash !== matched.passwordHash) {
    return { ok: false, error: 'Incorrect username or password.' };
  }

  const nextRegistry: AuthRegistry = {
    ...registry,
    activeUserId: matched.id,
  };
  saveAuthRegistry(nextRegistry);

  return { ok: true, user: toPublicUser(matched), registry: nextRegistry };
}

export function logoutUserAccount(): AuthRegistry {
  const registry = loadAuthRegistry();
  const nextRegistry: AuthRegistry = {
    ...registry,
    activeUserId: null,
  };
  saveAuthRegistry(nextRegistry);
  return nextRegistry;
}
