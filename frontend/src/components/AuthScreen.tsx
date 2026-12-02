import { useState, type FormEvent } from 'react';
import {
  isAuthConfigured,
  loginWithEmail,
  registerWithEmail,
  verifyEmailCode,
} from '../services/auth';
import type { AuthUser } from '../types/auction';

type AuthMode = 'signin' | 'signup' | 'confirm';

interface AuthScreenProps {
  onAuthenticated: (user: AuthUser | null) => void;
}

export default function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setIsBusy(true);

    try {
      if (mode === 'signin') {
        const user = await loginWithEmail(email, password);
        onAuthenticated(user);
      } else if (mode === 'signup') {
        const res = await registerWithEmail(email, password);
        if (res.isSignUpComplete) {
          setInfo('Account created. Sign in to continue.');
          setMode('signin');
        } else {
          setInfo('Verification code sent to your email.');
          setMode('confirm');
        }
      } else {
        await verifyEmailCode(email, code);
        const user = await loginWithEmail(email, password);
        onAuthenticated(user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="card auth-card">
        <div className="auth-header">
          <div className="brand-mark">CDA</div>
          <div>
            <h1 className="brand-title">Batch Call Auction</h1>
            <p className="user-subtitle">Periodic 5-Minute Double Auction Exchange</p>
          </div>
        </div>

        {!isAuthConfigured && (
          <div className="banner-error" role="alert">
            Cognito environment variables are missing. Copy <code>.env.example</code> to{' '}
            <code>.env</code> and add your deployed AWS Cognito &amp; API Gateway values.
          </div>
        )}

        <form onSubmit={handleSubmit} className="order-form">
          {mode !== 'confirm' && (
            <>
              <div className="field-group">
                <label className="field-label" htmlFor="auth-email">
                  Email
                </label>
                <input
                  id="auth-email"
                  className="text-input"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  disabled={isBusy || !isAuthConfigured}
                />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="auth-password">
                  Password
                </label>
                <input
                  id="auth-password"
                  className="text-input"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  disabled={isBusy || !isAuthConfigured}
                />
              </div>
            </>
          )}

          {mode === 'confirm' && (
            <div className="field-group">
              <label className="field-label" htmlFor="auth-code">
                Email Verification Code
              </label>
              <input
                id="auth-code"
                className="text-input"
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="6-digit code"
                disabled={isBusy}
              />
            </div>
          )}

          {info && <p className="form-info">{info}</p>}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="submit-btn submit-primary"
            disabled={isBusy || !isAuthConfigured}
          >
            {isBusy
              ? 'Please wait...'
              : mode === 'signin'
                ? 'Sign In'
                : mode === 'signup'
                  ? 'Create Account'
                  : 'Verify & Sign In'}
          </button>
        </form>

        <div className="auth-switch">
          {mode === 'signin' ? (
            <button
              type="button"
              className="text-action-btn"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
            >
              Need an account? Sign up
            </button>
          ) : (
            <button
              type="button"
              className="text-action-btn"
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
            >
              Already have an account? Sign in
            </button>
          )}
        </div>
      </section>
    </main>
  );
}

