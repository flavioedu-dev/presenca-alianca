import {
  getDemoUserId,
  readDemoDb,
  setDemoUserId,
} from '@/shared/lib/demoDb';
import type { AuthenticatedUser } from '@/shared/types/common';
import type { AuthCredentials, AuthService, DemoAccountOption } from '../domain/auth';

function mapDemoUser(profileId: string): AuthenticatedUser | null {
  const db = readDemoDb();
  const profile = db.profiles.find((item) => item.id === profileId && item.active) ?? db.profiles[0];
  if (!profile) return null;

  const teacher = db.teachers.find((item) => item.profile_id === profile.id && item.active);

  return {
    id: profile.id,
    fullName: profile.full_name,
    email: profile.email,
    role: profile.role,
    teacherId: teacher?.id ?? null,
  };
}

export const demoAuthService: AuthService = {
  async getCurrentUser() {
    return mapDemoUser(getDemoUserId());
  },

  async signIn(_credentials: AuthCredentials) {
    const user = mapDemoUser(getDemoUserId());
    if (!user) {
      throw new Error('Nenhuma conta de demonstração disponível.');
    }
    return user;
  },

  async signOut() {
    // Em modo de demonstração, manter usuário padrão facilita exploração contínua.
    setDemoUserId('profile-admin');
  },

  listDemoAccounts(): DemoAccountOption[] {
    const db = readDemoDb();
    return db.profiles
      .filter((p) => p.active)
      .map((p) => ({
        id: p.id,
        fullName: p.full_name,
        role: p.role,
        email: p.email,
      }));
  },

  async switchDemoUser(profileId: string) {
    setDemoUserId(profileId);
    const user = mapDemoUser(profileId);
    if (!user) {
      throw new Error('Perfil de demonstração não encontrado.');
    }
    return user;
  },
};
