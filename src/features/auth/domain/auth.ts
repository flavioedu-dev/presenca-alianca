import type { AuthenticatedUser } from '@/shared/types/common';

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface DemoAccountOption {
  id: string;
  fullName: string;
  role: 'admin' | 'teacher';
  email: string;
}

export interface AuthService {
  getCurrentUser(): Promise<AuthenticatedUser | null>;
  signIn(credentials: AuthCredentials): Promise<AuthenticatedUser>;
  signOut(): Promise<void>;
  listDemoAccounts?(): DemoAccountOption[];
  switchDemoUser?(profileId: string): Promise<AuthenticatedUser>;
}
