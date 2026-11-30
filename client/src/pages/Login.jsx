import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BrandMark from '../components/BrandMark';
import './Login.css';

function Icon({ name, className = '' }) {
  const common = { className, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  if (name === 'mail') return <svg {...common}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>;
  if (name === 'lock') return <svg {...common}><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg>;
  if (name === 'user') return <svg {...common}><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>;
  if (name === 'eye') return <svg {...common}><path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z"/><circle cx="12" cy="12" r="2.5"/></svg>;
  if (name === 'eye-off') return <svg {...common}><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10.7 10.7 0 0 1 12 5c6 0 9.5 7 9.5 7a15 15 0 0 1-3.2 4.1M6.2 6.2C4.1 7.7 2.5 12 2.5 12s3.5 7 9.5 7c1.1 0 2-.2 2.9-.6"/></svg>;
  if (name === 'heart') return <svg {...common}><path d="M20.8 8.8c0 5.4-8.8 11-8.8 11s-8.8-5.6-8.8-11A4.8 4.8 0 0 1 12 6.5a4.8 4.8 0 0 1 8.8 2.3Z"/></svg>;
  if (name === 'chart') return <svg {...common}><path d="M4 20V5M4 20h17"/><rect x="7" y="12" width="3" height="5" rx=".8"/><rect x="12" y="8" width="3" height="9" rx=".8"/><rect x="17" y="10" width="3" height="7" rx=".8"/></svg>;
  if (name === 'arrow') return <svg {...common}><path d="M5 12h14m-6-6 6 6-6 6"/></svg>;
  return <svg {...common} fill="currentColor" stroke="none"><path d="M12 2.2c.3.4 6.2 8 6.2 12.1A6.2 6.2 0 0 1 12 20.5a6.2 6.2 0 0 1-6.2-6.2C5.8 10.2 11.7 2.6 12 2.2Z"/></svg>;
}

function Wordmark() {
  return (
    <div className="auth-wordmark">
      <span className="auth-brand-symbol"><BrandMark /></span>
      <span className="auth-wordmark-copy"><strong>Sweety</strong><small>Blood Glucose Tracker</small></span>
    </div>
  );
}

function GlucoseMeter() {
  return (
    <div className="auth-meter" aria-hidden="true">
      <div className="auth-meter-body">
        <div className="auth-meter-screen"><strong>98</strong><span>mg/dL</span><i /></div>
        <span className="auth-meter-button" />
      </div>
      <span className="auth-meter-strip"><i /></span>
    </div>
  );
}

function Feature({ icon, firstLine, secondLine }) {
  return (
    <li className="auth-feature">
      <span className="auth-feature-icon"><Icon name={icon} /></span>
      <span>{firstLine}<br />{secondLine}</span>
    </li>
  );
}

function AuthField({ id, label, placeholder, value, onChange, type = 'text', icon, error, autoComplete, trailing, minLength }) {
  return (
    <div className="auth-field-group">
      <label htmlFor={id} className="visually-hidden">{label}</label>
      <span className={`auth-field ${error ? 'has-error' : ''}`}>
        <Icon name={icon} className="auth-field-icon" />
        <input id={id} name={id} type={type} value={value} placeholder={placeholder} autoComplete={autoComplete} minLength={minLength} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} onChange={(event) => onChange(event.target.value)} required />
        {trailing}
      </span>
      {error && <span id={`${id}-error`} className="auth-field-error">{error}</span>}
    </div>
  );
}

export default function Login({ initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';
  const isSignup = mode === 'signup';

  const switchMode = (next) => {
    setMode(next);
    setError('');
    setFieldErrors({});
    setShowPassword(false);
    setPassword('');
    setConfirmPassword('');
    setName('');
    setEmail('');
    void navigate(next === 'signup' ? '/register' : '/login', { replace: true });
  };

  const validate = () => {
    const next = {};
    if (isSignup && name.trim().length < 2) next.name = 'Please enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address.';
    if (password.length < 6) next.password = 'Use at least 6 characters.';
    if (isSignup && confirmPassword !== password) next.confirmPassword = 'Passwords don’t match.';
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!validate()) return;
    setLoading(true);
    try {
      if (isSignup) {
        await register(name.trim(), email.trim(), password);
        navigate('/dashboard', { replace: true, state: { justLoggedIn: true } });
      } else {
        await login(email.trim(), password, remember);
        navigate(from, { replace: true, state: { justLoggedIn: true } });
      }
    } catch (err) {
      setError(err.response?.data?.error || (isSignup ? 'Sign up failed. Please try again.' : 'Login failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const previewDemo = async () => {
    setError('');
    setLoading(true);
    try {
      await login('demo@sweety.com', 'Password123!', true);
      navigate('/dashboard', { replace: true, state: { justLoggedIn: true } });
    } catch (err) {
      setError(err.response?.data?.error || 'Demo workspace is unavailable right now.');
    } finally {
      setLoading(false);
    }
  };

  const clearFieldError = (field) => setFieldErrors((current) => {
    if (!current[field]) return current;
    const next = { ...current };
    delete next[field];
    return next;
  });

  return (
    <main className="auth-page">
      <section className="auth-card" aria-label={isSignup ? 'Create your Sweety account' : 'Sign in to Sweety'}>
        <section className="auth-hero-panel">
          <span className="auth-orb auth-orb-top" /><span className="auth-orb auth-orb-right" /><span className="auth-orb auth-orb-bottom" />
          <div className="auth-hero-brand"><Wordmark /></div>
          <span className="auth-divider" />
          <h1>Track. Monitor. <strong>Live Healthy.</strong></h1>
          <ul className="auth-features">
            <Feature icon="droplet" firstLine="Log" secondLine="your sugar" />
            <Feature icon="chart" firstLine="View" secondLine="insights" />
            <Feature icon="heart" firstLine="Take better" secondLine="care" />
          </ul>
          <div className="auth-illustration">
            <GlucoseMeter />
            <svg className="auth-heart-line" viewBox="0 0 240 80" fill="none" aria-hidden="true">
              <path d="M4 58c28-8 36-36 62-36 22 0 28 28 52 26 20-2 28-24 48-22 16 2 22 16 42 10" />
              <path d="M168 28c8 10 18 14 28 10 6-2 8 6 2 10-10 6-24 2-32-8" />
            </svg>
            <Icon name="heart" className="auth-illustration-heart" />
          </div>
          <p className="auth-hero-footnote">A little more insight. A little more peace of mind.</p>
        </section>

        <section className="auth-form-panel">
          <Icon name="droplet" className="auth-corner-drop" />
          <div className="auth-form-content">
            <h2>{isSignup ? 'Create your account' : 'Welcome Back!'}</h2>
            <p className="auth-intro">{isSignup ? 'Start a private log for your daily readings' : 'Login to continue tracking your health'}</p>

            <form className="auth-form" onSubmit={submit} noValidate>
              {isSignup && <AuthField id="name" label="Full name" placeholder="Full name" value={name} onChange={(value) => { setName(value); clearFieldError('name'); }} icon="user" error={fieldErrors.name} autoComplete="name" />}
              <AuthField id="email" label="Email address" placeholder="Email Address" value={email} onChange={(value) => { setEmail(value); clearFieldError('email'); }} type="email" icon="mail" error={fieldErrors.email} autoComplete="email" />
              <AuthField id="password" label="Password" placeholder="Password" value={password} onChange={(value) => { setPassword(value); clearFieldError('password'); }} type={showPassword ? 'text' : 'password'} icon="lock" error={fieldErrors.password} autoComplete={isSignup ? 'new-password' : 'current-password'} minLength={6} trailing={<button type="button" className="auth-password-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}><Icon name={showPassword ? 'eye-off' : 'eye'} /></button>} />
              {isSignup && <AuthField id="confirmPassword" label="Confirm password" placeholder="Confirm password" value={confirmPassword} onChange={(value) => { setConfirmPassword(value); clearFieldError('confirmPassword'); }} type={showPassword ? 'text' : 'password'} icon="lock" error={fieldErrors.confirmPassword} autoComplete="new-password" minLength={6} />}

              {!isSignup && (
                <div className="auth-options">
                  <button className="auth-remember" type="button" onClick={() => setRemember((value) => !value)} aria-pressed={remember}>
                    <span className={`auth-checkbox ${remember ? 'checked' : ''}`}>{remember && <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.2 2.9 2.8 6.1-6.2" /></svg>}</span>
                    <span>Remember me</span>
                  </button>
                  <span className="auth-private-note">Your health data stays private</span>
                </div>
              )}

              {error && <p className="auth-submit-error" role="alert">{error}</p>}
              <button type="submit" className="auth-submit" disabled={loading}>
                <span>{loading ? (isSignup ? 'Creating account…' : 'Signing in…') : isSignup ? 'Sign up' : 'Login'}</span>
                {!loading && <Icon name="arrow" />}
              </button>
            </form>

            <p className="auth-switch-copy">
              {isSignup ? 'Already tracking with Sweety? ' : 'Don’t have an account? '}
              <button type="button" onClick={() => switchMode(isSignup ? 'login' : 'signup')}>{isSignup ? 'Login ›' : 'Sign Up ›'}</button>
            </p>

            {!isSignup && <div className="auth-demo-link"><button type="button" onClick={previewDemo} disabled={loading}>Preview the demo workspace</button></div>}
            <p className="auth-form-footnote">Small steps toward feeling your best.</p>
          </div>
        </section>
      </section>
    </main>
  );
}
