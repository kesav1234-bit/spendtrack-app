import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  TrendingUp,
  UserRound,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { hasLegacyGuestData } from '../utils/authStorage';

export const AuthPage: React.FC = () => {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [pinVisible, setPinVisible] = useState(false);
  const [importLegacy, setImportLegacy] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const switchMode = (nextMode: 'login' | 'signup') => {
    setMode(nextMode);
    setError('');
    setPin('');
    setPinVisible(false);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');

    const result =
      mode === 'login'
        ? await login(username, pin)
        : await register({
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            username,
            pin,
            importLegacyData: importLegacy,
          });

    setBusy(false);
    if (!result.ok) setError(result.error ?? 'Something went wrong.');
  };

  return (
    <div className="auth-page">
      <header className="auth-topbar">
        <div className="auth-brand">
          <span className="auth-brand-mark"><Wallet aria-hidden="true" /></span>
          <span className="auth-brand-name"><strong>SpendTrack</strong><small>PERSONAL FINANCE</small></span>
        </div>
        <div className="auth-topbar-note"><span /> YOUR PRIVATE MONEY SPACE</div>
      </header>

      <main className="auth-layout">
        <section className="auth-form-side">
          <div className="auth-card">
            <div className="auth-heading">
              <p className="auth-kicker">{mode === 'login' ? 'WELCOME BACK' : 'START FOR FREE'}</p>
              <h1>
                {mode === 'login' ? <>Welcome <span>back.</span></> : <>Create your <span>account.</span></>}
              </h1>
              <p className="auth-subheading">
                {mode === 'login'
                  ? 'Pick up where you left off and see your finances clearly.'
                  : 'One simple place to bring your spending, budgets, and investments together.'}
              </p>
            </div>

            <div className="auth-tabs" role="group" aria-label="Account access">
              <button type="button" aria-pressed={mode === 'login'} className={mode === 'login' ? 'active' : ''} onClick={() => switchMode('login')}>Log in</button>
              <button type="button" aria-pressed={mode === 'signup'} className={mode === 'signup' ? 'active' : ''} onClick={() => switchMode('signup')}>Create account</button>
            </div>

            <form onSubmit={handleSubmit} className="auth-form">
              {mode === 'signup' && (
                <div className="auth-name-fields">
                  <label>
                    <span>First name</span>
                    <div className="auth-input">
                      <UserRound aria-hidden="true" />
                      <input
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Enter first name"
                        autoComplete="given-name"
                        maxLength={100}
                        required
                      />
                    </div>
                  </label>
                  <label>
                    <span>Last name</span>
                    <div className="auth-input">
                      <UserRound aria-hidden="true" />
                      <input
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Optional"
                        autoComplete="family-name"
                        maxLength={100}
                      />
                    </div>
                  </label>
                </div>
              )}

              <label>
                <span>Email or username</span>
                <div className="auth-input">
                  <UserRound aria-hidden="true" />
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter email or username"
                    autoComplete="username"
                    required
                  />
                </div>
              </label>

              <label>
                <span>4-digit PIN</span>
                <div className="auth-input">
                  <LockKeyhole aria-hidden="true" />
                  <input
                    type={pinVisible ? 'text' : 'password'}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="Enter your 4-digit PIN"
                    inputMode="numeric"
                    pattern="[0-9]{4}"
                    minLength={4}
                    maxLength={4}
                    required
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  />
                  <button
                    type="button"
                    className="auth-password-toggle"
                    onClick={() => setPinVisible((visible) => !visible)}
                    aria-label={pinVisible ? 'Hide PIN' : 'Show PIN'}
                    aria-pressed={pinVisible}
                  >
                    {pinVisible ? <EyeOff /> : <Eye />}
                  </button>
                </div>
                <small className="auth-pin-warning">A 4-digit PIN is less secure than a password. Don’t reuse your bank PIN.</small>
              </label>

              {mode === 'signup' && hasLegacyGuestData() && (
                <label className="auth-checkbox">
                  <input type="checkbox" checked={importLegacy} onChange={(e) => setImportLegacy(e.target.checked)} />
                  <span>Move existing guest data into this account</span>
                </label>
              )}

              {error && <p className="auth-error" role="alert">{error}</p>}

              <button type="submit" className="auth-submit" disabled={busy}>
                {busy ? 'Please wait...' : mode === 'login' ? 'Log in to SpendTrack' : 'Create my account'}
                {!busy && <ArrowRight className="h-5 w-5" />}
              </button>
            </form>

            <p className="auth-form-note"><ShieldCheck aria-hidden="true" /> Your account, your data. Always in your control.</p>
          </div>
        </section>

        <aside className="auth-art" aria-label="SpendTrack overview">
          <div className="auth-art-orbit auth-art-orbit-one" />
          <div className="auth-art-orbit auth-art-orbit-two" />
          <div className="auth-art-copy">
            <p>YOUR MONEY, IN FOCUS</p>
            <h2>Small steps.<br /><span>Stronger money habits.</span></h2>
            <span>Bring everyday spending, budgets, and investments into one clear picture.</span>
          </div>

          <div className="auth-visual-card">
            <div className="auth-visual-heading">
              <div><small>SPENDTRACK OVERVIEW</small><strong>Money, made clear.</strong></div>
              <span><Wallet aria-hidden="true" /></span>
            </div>
            <div className="auth-chart-panel">
              <div className="auth-chart-caption"><span>YOUR FINANCIAL MOMENTUM</span><TrendingUp aria-hidden="true" /></div>
              <div className="auth-chart" aria-hidden="true">
                {[34, 48, 41, 58, 52, 73, 64, 82, 76, 100].map((height, index) => (
                  <span key={index} style={{ height: `${height}%` }} />
                ))}
              </div>
              <div className="auth-chart-labels"><span>SPENDING</span><span>BUDGETS</span><span>INVESTMENTS</span></div>
            </div>
            <div className="auth-visual-foot">
              <span><BarChart3 aria-hidden="true" /></span>
              <p>Your whole financial picture,<br />one step at a time.</p>
              <ArrowUpRight aria-hidden="true" />
            </div>
          </div>

          <div className="auth-art-foot"><span /><p>Clearer choices start with a clearer view.</p></div>
        </aside>
      </main>
    </div>
  );
};
