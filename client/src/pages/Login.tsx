import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [twoFactorStep, setTwoFactorStep] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [twoFactorData, setTwoFactorData] = useState<any>(null);
  const { login, completeTwoFactorLogin } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const data = await login(email, password);
      if (data.requiresTwoFactor) {
        setTwoFactorStep(true);
        setTwoFactorData(data);
      } else {
        localStorage.setItem('flowchat_token', data.token);
        navigate('/chat');
        window.location.reload();
      }
    } catch (err: any) {
      setError(err.response?.data?.error || t('auth.loginFailed'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleTwoFactorSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      await completeTwoFactorLogin(twoFactorData.userId, twoFactorData.tempToken, twoFactorCode);
      navigate('/chat');
      window.location.reload();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Invalid verification code');
    } finally {
      setIsLoading(false);
    }
  };

  if (twoFactorStep) {
    return (
      <div className="auth-page">
        <div className="auth-container">
          <div className="auth-header">
            <div className="auth-logo">
              <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
                <rect width="40" height="40" rx="10" fill="#6366f1" />
                <path d="M10 12h20v4l-6 6v6l-4-2v-4l-6-6v-4z" fill="white" />
              </svg>
              <span className="auth-logo-text">FlowChat</span>
            </div>
            <h1>Two-Factor Authentication</h1>
            <p>Enter the 6-digit code from your authenticator app</p>
          </div>
          {error && <div className="auth-error">{error}</div>}
          <form onSubmit={handleTwoFactorSubmit} className="auth-form">
            <div className="form-group">
              <label>Authentication Code</label>
              <input
                type="text"
                value={twoFactorCode}
                onChange={(e) => setTwoFactorCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                placeholder="000000"
                required
                autoFocus
                maxLength={6}
                inputMode="numeric"
                pattern="[0-9]{6}"
                className="two-factor-input"
                autoComplete="one-time-code"
              />
            </div>
            <button type="submit" className="btn btn-primary btn-full" disabled={isLoading || twoFactorCode.length !== 6}>
              {isLoading ? <span className="spinner" /> : 'Verify & Sign In'}
            </button>
            <button type="button" className="btn btn-secondary btn-full" onClick={() => { setTwoFactorStep(false); setTwoFactorCode(''); }}>
              Back
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-header">
          <div className="auth-logo">
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
              <rect width="40" height="40" rx="10" fill="#6366f1" />
              <path d="M10 12h20v4l-6 6v6l-4-2v-4l-6-6v-4z" fill="white" />
            </svg>
            <span className="auth-logo-text">FlowChat</span>
          </div>
          <h1>{t('auth.welcomeBack')}</h1>
          <p>{t('auth.signInToChat')}</p>
        </div>
        {error && <div className="auth-error">{error}</div>}
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="email">{t('auth.email')}</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('auth.emailPlaceholder')} required autoFocus />
          </div>
          <div className="form-group">
            <label htmlFor="password">{t('auth.password')}</label>
            <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t('auth.passwordPlaceholder')} required />
          </div>
          <button type="submit" className="btn btn-primary btn-full" disabled={isLoading}>
            {isLoading ? <span className="spinner" /> : t('auth.signIn')}
          </button>
          <Link to="/forgot-password" className="auth-forgot-link">{t('auth.forgotPassword')}</Link>
        </form>
        <p className="auth-footer">{t('auth.noAccount')} <Link to="/register">{t('auth.createOne')}</Link></p>
      </div>
    </div>
  );
}
