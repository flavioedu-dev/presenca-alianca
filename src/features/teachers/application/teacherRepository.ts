import { isDemoMode } from '@/shared/lib/config';
import type { TeacherRepository } from '../domain/teacher';
import { demoTeacherRepository } from '../infrastructure/demoTeacherRepository';
import { supabaseTeacherRepository } from '../infrastructure/supabaseTeacherRepository';

export const teacherRepository: TeacherRepository = isDemoMode
  ? demoTeacherRepository
  : supabaseTeacherRepository;
