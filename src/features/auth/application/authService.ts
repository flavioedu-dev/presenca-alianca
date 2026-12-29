import { isDemoMode } from '@/shared/lib/config';
import type { AuthService } from '../domain/auth';
import { demoAuthService } from '../infrastructure/demoAuthService';
import { supabaseAuthService } from '../infrastructure/supabaseAuthService';

export const authService: AuthService = isDemoMode ? demoAuthService : supabaseAuthService;
