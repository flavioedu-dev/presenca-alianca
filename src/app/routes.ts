import {
  BarChart3,
  BookOpen,
  CalendarRange,
  ClipboardCheck,
  UserCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { UserRole } from '@/shared/types/common';

export type AppRouteId =
  | 'attendance'
  | 'reports'
  | 'students'
  | 'classes'
  | 'periods'
  | 'teachers';

export interface RouteDefinition {
  id: AppRouteId;
  label: string;
  section: 'principal' | 'cadastros';
  icon: LucideIcon;
  adminOnly?: boolean;
}

export const APP_ROUTES: ReadonlyArray<RouteDefinition> = [
  { id: 'attendance', label: 'Frequência', section: 'principal', icon: ClipboardCheck },
  { id: 'reports', label: 'Relatórios', section: 'principal', icon: BarChart3 },
  { id: 'students', label: 'Alunos', section: 'cadastros', icon: Users },
  { id: 'classes', label: 'Turmas', section: 'cadastros', icon: BookOpen },
  { id: 'periods', label: 'Períodos', section: 'cadastros', icon: CalendarRange },
  { id: 'teachers', label: 'Professores', section: 'cadastros', icon: UserCheck, adminOnly: true },
];

export function getRoutesForRole(role: UserRole): RouteDefinition[] {
  return APP_ROUTES.filter((route) => !route.adminOnly || role === 'admin');
}
