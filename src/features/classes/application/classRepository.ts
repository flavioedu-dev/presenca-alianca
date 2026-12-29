import { isDemoMode } from '@/shared/lib/config';
import type { ClassRepository } from '../domain/classGroup';
import { demoClassRepository } from '../infrastructure/demoClassRepository';
import { supabaseClassRepository } from '../infrastructure/supabaseClassRepository';

export const classRepository: ClassRepository = isDemoMode
  ? demoClassRepository
  : supabaseClassRepository;
