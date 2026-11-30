import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BrandLogo from './BrandLogo';
import RevealText from './ui/reveal-text';
import './LoginWelcomeToast.css';

export default function LoginWelcomeToast() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const justLoggedIn = Boolean(location.state?.justLoggedIn);
    const alreadyShown = sessionStorage.getItem('sweetyWelcomeShown') === 'true';
    if (!justLoggedIn && alreadyShown) return;
    sessionStorage.setItem('sweetyWelcomeShown', 'true');
    setVisible(true);
    if (justLoggedIn) {
      navigate(`${location.pathname}${location.search}${location.hash}`, { replace: true, state: null });
    }
  }, [location.state?.justLoggedIn, location.pathname, location.search, location.hash, navigate]);

  useEffect(() => {
    if (!visible) return undefined;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timeout = window.setTimeout(() => setVisible(false), reducedMotion ? 500 : 2700);
    return () => window.clearTimeout(timeout);
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="login-welcome-screen" role="status" aria-live="polite">
      <span className="welcome-screen-glow welcome-screen-glow-one" aria-hidden="true" />
      <span className="welcome-screen-glow welcome-screen-glow-two" aria-hidden="true" />
      <span className="welcome-screen-spark welcome-screen-spark-one" aria-hidden="true">✦</span>
      <span className="welcome-screen-spark welcome-screen-spark-two" aria-hidden="true">✧</span>
      <div className="welcome-screen-content">
        <span className="welcome-logo-aura" aria-hidden="true" />
        <div className="welcome-screen-wordmark">
          <BrandLogo variant="light" markOnly className="welcome-screen-mark" />
          <RevealText text="Sweety" className="welcome-screen-logo-text" />
        </div>
        <p className="welcome-screen-brand-caption">Blood Glucose Tracker</p>
        <span className="welcome-heartbeat" aria-hidden="true">
          <svg viewBox="0 0 220 42" fill="none"><path d="M2 22h54l15-15 22 30 21-30 17 15h87" /></svg>
        </span>
        <h1>Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}!</h1>
        <p>Your health journey continues here.</p>
      </div>
    </div>
  );
}
