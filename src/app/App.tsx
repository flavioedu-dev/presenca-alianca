import { useCallback, useEffect, useState } from 'react';
import { AttendancePage } from '@/features/attendance/components/AttendancePage';
import { authService } from '@/features/auth/application/authService';
import { LoginPage } from '@/features/auth/components/LoginPage';
import type { AuthCredentials, DemoAccountOption } from '@/features/auth/domain/auth';
import { ClassesPage } from '@/features/classes/components/ClassesPage';
import { PeriodsPage } from '@/features/periods/components/PeriodsPage';
import { ReportsPage } from '@/features/reports/components/ReportsPage';
import { StudentsPage } from '@/features/students/components/StudentsPage';
import { TeachersPage } from '@/features/teachers/components/TeachersPage';
import { isDemoMode } from '@/shared/lib/config';
import { resetDemoDb } from '@/shared/lib/demoDb';
import type { AuthenticatedUser } from '@/shared/types/common';
import { AppShell } from './AppShell';
import type { AppRouteId } from './routes';

export function App() {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [activeRoute, setActiveRoute] = useState<AppRouteId>('attendance');
  const [demoAccounts, setDemoAccounts] = useState<DemoAccountOption[]>([]);
  const [dataRevision, setDataRevision] = useState(0);

  const refreshDemoAccounts = useCallback(() => {
    if (isDemoMode && authService.listDemoAccounts) {
      setDemoAccounts(authService.listDemoAccounts());
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    authService
      .getCurrentUser()
      .then((current) => {
        if (cancelled) return;
        setUser(current);
        refreshDemoAccounts();
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setInitializing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [refreshDemoAccounts]);

  // Sempre que professores são alterados em modo demo, manter seletor atualizado
  useEffect(() => {
    refreshDemoAccounts();
  }, [activeRoute, dataRevision, refreshDemoAccounts]);

  async function handleLogin(credentials: AuthCredentials) {
    const authenticated = await authService.signIn(credentials);
    setUser(authenticated);
    setActiveRoute('attendance');
  }

  async function handleSignOut() {
    await authService.signOut();
    if (isDemoMode) {
      const fallback = await authService.getCurrentUser();
      setUser(fallback);
    } else {
      setUser(null);
    }
  }

  async function handleSwitchDemoUser(profileId: string) {
    if (!authService.switchDemoUser) return;
    const switched = await authService.switchDemoUser(profileId);
    setUser(switched);
    if (switched.role !== 'admin' && activeRoute === 'teachers') {
      setActiveRoute('attendance');
    }
    setDataRevision((prev) => prev + 1);
  }

  async function handleResetDemoData() {
    resetDemoDb();
    refreshDemoAccounts();
    const refreshedUser = await authService.getCurrentUser();
    setUser(refreshedUser);
    setDataRevision((prev) => prev + 1);
  }

  if (initializing) {
    return (
      <div className="auth-page">
        <div className="loading-state">Carregando sistema...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  const pageKey = `${user.id}-${dataRevision}`;

  let content = <AttendancePage key={pageKey} currentUser={user} />;
  switch (activeRoute) {
    case 'attendance':
      content = <AttendancePage key={pageKey} currentUser={user} />;
      break;
    case 'reports':
      content = <ReportsPage key={pageKey} currentUser={user} />;
      break;
    case 'students':
      content = <StudentsPage key={pageKey} currentUser={user} />;
      break;
    case 'classes':
      content = <ClassesPage key={pageKey} currentUser={user} />;
      break;
    case 'periods':
      content = <PeriodsPage key={pageKey} currentUser={user} />;
      break;
    case 'teachers':
      content = <TeachersPage key={pageKey} currentUser={user} />;
      break;
  }

  return (
    <AppShell
      currentUser={user}
      activeRoute={activeRoute}
      onNavigate={setActiveRoute}
      onSignOut={() => void handleSignOut()}
      demoAccounts={demoAccounts}
      onSwitchDemoUser={(id) => void handleSwitchDemoUser(id)}
      onResetDemoData={() => void handleResetDemoData()}
    >
      {content}
    </AppShell>
  );
}
