import { useState, type ReactNode } from 'react';
import { FlaskConical, LogOut, Menu, Monitor, RotateCcw, X } from 'lucide-react';
import type { DemoAccountOption } from '@/features/auth/domain/auth';
import { isDemoMode } from '@/shared/lib/config';
import type { AuthenticatedUser } from '@/shared/types/common';
import { getRoutesForRole, type AppRouteId } from './routes';

interface AppShellProps {
  currentUser: AuthenticatedUser;
  activeRoute: AppRouteId;
  onNavigate: (route: AppRouteId) => void;
  onSignOut: () => void;
  demoAccounts?: DemoAccountOption[];
  onSwitchDemoUser?: (profileId: string) => void;
  onResetDemoData?: () => void;
  children: ReactNode;
}

export function AppShell({
  currentUser,
  activeRoute,
  onNavigate,
  onSignOut,
  demoAccounts = [],
  onSwitchDemoUser,
  onResetDemoData,
  children,
}: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const visibleRoutes = getRoutesForRole(currentUser.role);
  const principalRoutes = visibleRoutes.filter((r) => r.section === 'principal');
  const cadastroRoutes = visibleRoutes.filter((r) => r.section === 'cadastros');

  function handleSelectRoute(routeId: AppRouteId) {
    onNavigate(routeId);
    setSidebarOpen(false);
  }

  return (
    <div className="app-layout">
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Menu principal">
        <div className="sidebar-brand">
          <div className="brand-mark">
            <Monitor size={19} />
          </div>
          <div>
            <div className="brand-title">Casa Aliança</div>
            <div className="brand-subtitle">Oficina de Informática</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Rotina</div>
          {principalRoutes.map((route) => {
            const Icon = route.icon;
            return (
              <button
                key={route.id}
                type="button"
                className={`nav-item ${activeRoute === route.id ? 'active' : ''}`}
                onClick={() => handleSelectRoute(route.id)}
              >
                <Icon size={18} />
                <span>{route.label}</span>
              </button>
            );
          })}

          <div className="nav-section-label">Gestão</div>
          {cadastroRoutes.map((route) => {
            const Icon = route.icon;
            return (
              <button
                key={route.id}
                type="button"
                className={`nav-item ${activeRoute === route.id ? 'active' : ''}`}
                onClick={() => handleSelectRoute(route.id)}
              >
                <Icon size={18} />
                <span>{route.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <span className="user-name" title={currentUser.fullName}>
              {currentUser.fullName}
            </span>
            <span className="user-role">
              {currentUser.role === 'admin' ? 'Administrador(a)' : 'Professor(a)'}
            </span>
          </div>

          {isDemoMode && demoAccounts.length > 0 && onSwitchDemoUser ? (
            <div className="demo-switcher">
              <label htmlFor="demo-role-select">Testar como:</label>
              <select
                id="demo-role-select"
                value={currentUser.id}
                onChange={(event) => onSwitchDemoUser(event.target.value)}
              >
                {demoAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.fullName} ({account.role === 'admin' ? 'Admin' : 'Prof.'})
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {!isDemoMode ? (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onSignOut}>
              <LogOut size={14} />
              Sair
            </button>
          ) : null}
        </div>
      </aside>

      <div className="main-area">
        <header className="mobile-header">
          <div className="mobile-header-title">
            <div className="brand-mark" style={{ width: 30, height: 30 }}>
              <Monitor size={16} />
            </div>
            <span>Casa Aliança</span>
          </div>
          <button
            type="button"
            className="btn-icon"
            onClick={() => setSidebarOpen((open) => !open)}
            aria-label={sidebarOpen ? 'Fechar menu' : 'Abrir menu'}
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </header>

        {isDemoMode ? (
          <div className="demo-topbar">
            <div className="demo-topbar-left">
              <FlaskConical size={15} />
              <span>
                <strong>Modo de demonstração local.</strong> Configure `.env.local` para conectar ao
                Supabase.
              </span>
            </div>
            {onResetDemoData ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onResetDemoData}
              >
                <RotateCcw size={13} />
                Restaurar dados
              </button>
            ) : null}
          </div>
        ) : null}

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
