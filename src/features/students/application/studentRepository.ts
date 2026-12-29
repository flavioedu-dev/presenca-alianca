import { isDemoMode } from '@/shared/lib/config';
import type { StudentRepository } from '../domain/student';
import { demoStudentRepository } from '../infrastructure/demoStudentRepository';
import { supabaseStudentRepository } from '../infrastructure/supabaseStudentRepository';

export const studentRepository: StudentRepository = isDemoMode
  ? demoStudentRepository
  : supabaseStudentRepository;
