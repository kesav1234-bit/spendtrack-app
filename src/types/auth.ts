export interface UserAccount {
  id: string;
  name: string;
  lastName?: string;
  username: string; // normalized lowercase
  passwordHash: string;
  salt: string;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  lastName: string;
  username: string;
  createdAt: string;
  avatarDataUrl: string | null;
}

export interface AuthRegistry {
  version: number;
  users: UserAccount[];
  activeUserId: string | null;
}
