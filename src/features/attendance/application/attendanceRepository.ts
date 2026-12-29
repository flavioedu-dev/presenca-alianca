import { isDemoMode } from '@/shared/lib/config';
import type { AttendanceRepository } from '../domain/attendance';
import { demoAttendanceRepository } from '../infrastructure/demoAttendanceRepository';
import { supabaseAttendanceRepository } from '../infrastructure/supabaseAttendanceRepository';

export const attendanceRepository: AttendanceRepository = isDemoMode
  ? demoAttendanceRepository
  : supabaseAttendanceRepository;
