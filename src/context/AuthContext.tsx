import React, { createContext, useContext, useEffect, useState } from 'react';
import type { PublicUser } from '../types/auth';
import {
  BACKEND_SESSION_STORAGE_KEY,
  cancelBackendEmailChange,
  clearBackendSession,
  confirmBackendEmailChange,
  getBackendSession,
  loginBackendAccount,
  registerBackendAccount,
  revokeBackendSession,
  sendBackendEmailChangeCode,
  updateBackendProfile,
  updateBackendProfilePhoto,
} from '../utils/backend';

interface AuthContextValue {
  activeUser: PublicUser | null;
  login: (username: string, pin: string) => Promise<{ ok: boolean; error?: string }>;
  register: (params: {
    firstName: string;
    lastName: string;
    username: string;
    pin: string;
    importLegacyData?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  updateProfile: (params: {
    firstName: string;
    lastName: string;
    username: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  sendEmailChangeCode: (newEmail: string) => Promise<{
    ok: boolean;
    destination?: string;
    error?: string;
  }>;
  confirmEmailChange: (params: {
    code: string;
    firstName: string;
    lastName: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  cancelEmailChange: () => Promise<{ ok: boolean; error?: string }>;
  updateProfilePhoto: (avatarDataUrl: string | null) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeUser, setActiveUser] = useState<PublicUser | null>(
    () => getBackendSession()?.user ?? null
  );

  useEffect(() => {
    const syncSession = (event: StorageEvent) => {
      if (event.key !== BACKEND_SESSION_STORAGE_KEY && event.key !== null) return;
      setActiveUser(getBackendSession()?.user ?? null);
    };

    window.addEventListener('storage', syncSession);
    return () => window.removeEventListener('storage', syncSession);
  }, []);

  const login = async (username: string, pin: string) => {
    try {
      const session = await loginBackendAccount(username, pin);
      setActiveUser(session.user);
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Could not log in.',
      };
    }
  };

  const register = async (params: {
    firstName: string;
    lastName: string;
    username: string;
    pin: string;
    importLegacyData?: boolean;
  }) => {
    try {
      const session = await registerBackendAccount({
        ...params,
        importLegacyData: params.importLegacyData ?? false,
      });
      setActiveUser(session.user);
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Could not create your account.',
      };
    }
  };

  const logout = () => {
    const revokeSession = revokeBackendSession();
    clearBackendSession();
    setActiveUser(null);
    void revokeSession.catch((error: unknown) => {
      console.error('Could not revoke the server session during logout.', error);
    });
  };

  const updateProfile = async (params: { firstName: string; lastName: string; username: string }) => {
    try {
      const user = await updateBackendProfile(params);
      setActiveUser(user);
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Could not update your profile.',
      };
    }
  };

  const sendEmailChangeCode = async (newEmail: string) => {
    try {
      const destination = await sendBackendEmailChangeCode(newEmail);
      return { ok: true, destination };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Could not send an email verification code.',
      };
    }
  };

  const confirmEmailChange = async (params: {
    code: string;
    firstName: string;
    lastName: string;
  }) => {
    try {
      const user = await confirmBackendEmailChange(params);
      setActiveUser(user);
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Could not verify the email change.',
      };
    }
  };

  const cancelEmailChange = async () => {
    try {
      await cancelBackendEmailChange();
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Could not cancel email verification.',
      };
    }
  };

  const updateProfilePhoto = async (avatarDataUrl: string | null) => {
    try {
      const user = await updateBackendProfilePhoto(avatarDataUrl);
      setActiveUser(user);
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Could not update your profile photo.',
      };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        activeUser,
        login,
        register,
        updateProfile,
        sendEmailChangeCode,
        confirmEmailChange,
        cancelEmailChange,
        updateProfilePhoto,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
