import { isDemoMode } from '@/shared/lib/config';
import type { PeriodRepository } from '../domain/period';
import { demoPeriodRepository } from '../infrastructure/demoPeriodRepository';
import { supabasePeriodRepository } from '../infrastructure/supabasePeriodRepository';

export const periodRepository: PeriodRepository = isDemoMode
  ? demoPeriodRepository
  : supabasePeriodRepository;
