import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const rpcMock = vi.hoisted(() => vi.fn());
const invokeMock = vi.hoisted(() => vi.fn());

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ rpc: rpcMock, functions: { invoke: invokeMock } }),
}));

describe('backend session storage', () => {
  let values: Map<string, string>;
  let backend: typeof import('../backend');

  beforeEach(async () => {
    values = new Map();
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test-anon-key');
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    });
    rpcMock.mockReset();
    invokeMock.mockReset();
    vi.resetModules();
    backend = await import('../backend');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('restores a persisted session using the stored token field', () => {
    const { BACKEND_SESSION_STORAGE_KEY, getBackendSession } = backend;
    const session = {
      token: 'a'.repeat(64),
      user: {
        id: 'user-1',
        name: 'Test User',
        username: 'test-user',
        createdAt: '2026-12-11T00:00:00.000Z',
      },
    };
    values.set(BACKEND_SESSION_STORAGE_KEY, JSON.stringify(session));

    expect(getBackendSession()).toEqual({
      ...session,
      user: { ...session.user, lastName: '', avatarDataUrl: null },
    });
  });

  it('returns null for malformed stored sessions', () => {
    const { BACKEND_SESSION_STORAGE_KEY, getBackendSession } = backend;
    values.set(BACKEND_SESSION_STORAGE_KEY, JSON.stringify({ session_token: 'a'.repeat(64) }));

    expect(getBackendSession()).toBeNull();
  });

  it('registers an account with separate first and last names', async () => {
    const { BACKEND_SESSION_STORAGE_KEY, getBackendSession, registerBackendAccount } = backend;
    const sessionToken = 'b'.repeat(64);
    rpcMock.mockResolvedValue({
      data: {
        session_token: sessionToken,
        user: {
          id: 'user-2',
          name: 'Taylor',
          lastName: 'Jones',
          username: 'taylor@example.com',
          createdAt: '2026-12-11T00:00:00.000Z',
          avatarDataUrl: null,
        },
      },
      error: null,
    });

    await expect(
      registerBackendAccount({
        firstName: 'Taylor',
        lastName: 'Jones',
        username: 'taylor@example.com',
        pin: '1234',
        importLegacyData: false,
      })
    ).resolves.toMatchObject({ token: sessionToken, user: { name: 'Taylor', lastName: 'Jones' } });

    expect(rpcMock).toHaveBeenCalledWith('spendtrack_register', {
      p_first_name: 'Taylor',
      p_last_name: 'Jones',
      p_username: 'taylor@example.com',
      p_pin: '1234',
      p_initial_data: null,
    });
    expect(getBackendSession()?.user.lastName).toBe('Jones');
    expect(values.has(BACKEND_SESSION_STORAGE_KEY)).toBe(true);
  });

  it('updates and persists the current profile through the authenticated backend', async () => {
    const { BACKEND_SESSION_STORAGE_KEY, getBackendSession, updateBackendProfile } = backend;
    const session = {
      token: 'a'.repeat(64),
      user: {
        id: 'user-1',
        name: 'Test User',
        lastName: '',
        username: 'test-user',
        createdAt: '2026-12-11T00:00:00.000Z',
      },
    };
    const updatedUser = {
      ...session.user,
      name: 'Updated',
      lastName: 'Name',
      username: 'updated@example.com',
      avatarDataUrl: null,
    };
    values.set(BACKEND_SESSION_STORAGE_KEY, JSON.stringify(session));
    rpcMock.mockResolvedValue({ data: updatedUser, error: null });

    await expect(
      updateBackendProfile({
        firstName: updatedUser.name,
        lastName: updatedUser.lastName,
        username: updatedUser.username,
      })
    ).resolves.toEqual(updatedUser);

    expect(rpcMock).toHaveBeenCalledWith('spendtrack_update_profile', {
      p_session_token: session.token,
      p_first_name: updatedUser.name,
      p_last_name: updatedUser.lastName,
      p_username: updatedUser.username,
    });
    expect(getBackendSession()).toEqual({ ...session, user: updatedUser });
  });

  it('preserves the current session when the backend rejects a profile update', async () => {
    const { BACKEND_SESSION_STORAGE_KEY, getBackendSession, updateBackendProfile } = backend;
    const session = {
      token: 'a'.repeat(64),
      user: {
        id: 'user-1',
        name: 'Test User',
        lastName: '',
        username: 'test-user',
        createdAt: '2026-12-11T00:00:00.000Z',
      },
    };
    values.set(BACKEND_SESSION_STORAGE_KEY, JSON.stringify(session));
    rpcMock.mockResolvedValue({
      data: null,
      error: { message: 'This email address or username is already in use.' },
    });

    await expect(
      updateBackendProfile({
        firstName: 'Updated',
        lastName: 'Name',
        username: 'taken@example.com',
      })
    ).rejects.toThrow('This email address or username is already in use.');
    expect(getBackendSession()).toEqual({
      ...session,
      user: { ...session.user, avatarDataUrl: null },
    });
  });

  it('requests an email change code without exposing the code to the browser', async () => {
    const { BACKEND_SESSION_STORAGE_KEY, sendBackendEmailChangeCode } = backend;
    const session = {
      token: 'a'.repeat(64),
      user: {
        id: 'user-1',
        name: 'Test User',
        lastName: '',
        username: 'test@example.com',
        createdAt: '2026-12-11T00:00:00.000Z',
      },
    };
    values.set(BACKEND_SESSION_STORAGE_KEY, JSON.stringify(session));
    invokeMock.mockResolvedValue({
      data: { destination: 't***@example.com' },
      error: null,
    });

    await expect(sendBackendEmailChangeCode('new@example.com')).resolves.toBe(
      't***@example.com'
    );
    expect(invokeMock).toHaveBeenCalledWith('spendtrack-email-change', {
      body: {
        action: 'send',
        newEmail: 'new@example.com',
        sessionToken: session.token,
      },
    });
  });

  it('verifies an email change and persists the returned user', async () => {
    const {
      BACKEND_SESSION_STORAGE_KEY,
      confirmBackendEmailChange,
      getBackendSession,
    } = backend;
    const session = {
      token: 'a'.repeat(64),
      user: {
        id: 'user-1',
        name: 'Test User',
        lastName: '',
        username: 'test@example.com',
        createdAt: '2026-12-11T00:00:00.000Z',
      },
    };
    const updatedUser = {
      ...session.user,
      name: 'Updated',
      lastName: 'Name',
      username: 'updated@example.com',
      avatarDataUrl: null,
    };
    values.set(BACKEND_SESSION_STORAGE_KEY, JSON.stringify(session));
    invokeMock.mockResolvedValue({ data: { user: updatedUser }, error: null });

    await expect(
      confirmBackendEmailChange({
        code: '0421',
        firstName: 'Updated',
        lastName: 'Name',
      })
    ).resolves.toEqual(updatedUser);
    expect(invokeMock).toHaveBeenCalledWith('spendtrack-email-change', {
      body: {
        action: 'verify',
        code: '0421',
        firstName: 'Updated',
        lastName: 'Name',
        sessionToken: session.token,
      },
    });
    expect(getBackendSession()).toEqual({ ...session, user: updatedUser });
  });

  it('updates and persists the profile photo through the authenticated backend', async () => {
    const {
      BACKEND_SESSION_STORAGE_KEY,
      getBackendSession,
      updateBackendProfilePhoto,
    } = backend;
    const session = {
      token: 'a'.repeat(64),
      user: {
        id: 'user-1',
        name: 'Test User',
        lastName: 'User',
        username: 'test-user',
        createdAt: '2026-12-11T00:00:00.000Z',
        avatarDataUrl: null,
      },
    };
    const avatarDataUrl = 'data:image/jpeg;base64,YQ==';
    const updatedUser = { ...session.user, avatarDataUrl };
    values.set(BACKEND_SESSION_STORAGE_KEY, JSON.stringify(session));
    rpcMock.mockResolvedValue({ data: updatedUser, error: null });

    await expect(updateBackendProfilePhoto(avatarDataUrl)).resolves.toEqual(updatedUser);
    expect(rpcMock).toHaveBeenCalledWith('spendtrack_update_profile_photo', {
      p_session_token: session.token,
      p_avatar_data_url: avatarDataUrl,
    });
    expect(getBackendSession()).toEqual({ ...session, user: updatedUser });
  });

  it('explains when profile photo support is missing from the backend schema', async () => {
    const { BACKEND_SESSION_STORAGE_KEY, updateBackendProfilePhoto } = backend;
    values.set(
      BACKEND_SESSION_STORAGE_KEY,
      JSON.stringify({
        token: 'a'.repeat(64),
        user: {
          id: 'user-1',
          name: 'Test User',
          username: 'test-user',
          createdAt: '2026-12-11T00:00:00.000Z',
        },
      })
    );
    rpcMock.mockResolvedValue({
      data: null,
      error: { code: 'PGRST202', message: 'Function not found in schema cache.' },
    });

    await expect(updateBackendProfilePhoto(null)).rejects.toThrow(
      'Profile photo support is not enabled in Supabase yet.'
    );
  });
});
