import { useState, type FormEvent } from 'react';
import { Monitor } from 'lucide-react';
import { FeedbackBanner } from '@/shared/components/FeedbackBanner';
import { PasswordInput } from '@/shared/components/PasswordInput';
import { getFriendlyErrorMessage } from '@/shared/lib/errors';
import type { AuthCredentials } from '../domain/auth';

interface LoginPageProps {
  onLogin: (credentials: AuthCredentials) => Promise<void>;
}

export function LoginPage({ onLogin }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Informe seu e-mail e sua senha.');
      return;
    }

    setSubmitting(true);
    try {
      await onLogin({ email, password });
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Não foi possível entrar.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-mark">
            <Monitor size={20} />
          </div>
          <div>
            <h1>Casa Aliança</h1>
            <p>Frequência — Oficina de Informática</p>
          </div>
        </div>

        <FeedbackBanner message={error ? { type: 'error', text: error } : null} />

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="login-email">E-mail</label>
            <input
              id="login-email"
              className="input"
              type="email"
              autoComplete="email"
              placeholder="professor@casaalianca.org"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="login-password">Senha</label>
            <PasswordInput
              id="login-password"
              autoComplete="current-password"
              placeholder="Digite sua senha"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <p className="field-hint">
          As contas de professores são criadas pela administração da Casa Aliança.
        </p>
      </div>
    </div>
  );
}
