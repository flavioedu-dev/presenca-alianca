import { getSupabaseClient } from '@/shared/lib/supabase';
import { getFriendlyErrorMessage } from '@/shared/lib/errors';
import type { AuthenticatedUser } from '@/shared/types/common';
import type { AuthCredentials, AuthService } from '../domain/auth';

async function loadAuthenticatedProfile(userId: string, fallbackEmail: string): Promise<AuthenticatedUser> {
  const supabase = getSupabaseClient();

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, full_name, email, role, active')
    .eq('id', userId)
    .single();

  if (profileError || !profile) {
    throw new Error('Perfil de acesso não encontrado. Solicite liberação à administração.');
  }

  if (!profile.active) {
    await supabase.auth.signOut();
    throw new Error('Sua conta está inativa. Procure a administração da Casa Aliança.');
  }

  let teacherId: string | null = null;
  if (profile.role === 'teacher') {
    const { data: teacher } = await supabase
      .from('teachers')
      .select('id')
      .eq('profile_id', userId)
      .eq('active', true)
      .maybeSingle();

    teacherId = teacher?.id ?? null;
  }

  return {
    id: profile.id,
    fullName: profile.full_name,
    email: profile.email ?? fallbackEmail,
    role: profile.role,
    teacherId,
  };
}

export const supabaseAuthService: AuthService = {
  async getCurrentUser() {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      return null;
    }
    return loadAuthenticatedProfile(data.user.id, data.user.email ?? '');
  },

  async signIn(credentials: AuthCredentials) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: credentials.email.trim().toLowerCase(),
      password: credentials.password,
    });

    if (error || !data.user) {
      throw new Error(getFriendlyErrorMessage(error, 'E-mail ou senha inválidos.'));
    }

    return loadAuthenticatedProfile(data.user.id, data.user.email ?? '');
  },

  async signOut() {
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(getFriendlyErrorMessage(error, 'Não foi possível encerrar a sessão.'));
    }
  },
};
