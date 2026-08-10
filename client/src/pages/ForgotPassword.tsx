import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../services/api';
import { useTranslation } from 'react-i18next';

export default function ForgotPassword() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      await authApi.forgotPassword(email);
      setSuccess(true);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to send reset email');
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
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
            <h1>{t('auth.checkEmail')}</h1>
            <p>{t('auth.resetSent')}</p>
          </div>
          <div className="auth-success" style={{ textAlign: 'center', padding: '12px 0' }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#9ece6a" strokeWidth="2" style={{ marginBottom: 12 }}>
              <path d="M22 2L11 13" /><path d="M22 2L15 22l-4-9-9-4z" />
            </svg>
            <p>{t('auth.resetSentDesc')}</p>
          </div>
          <p className="auth-footer" style={{ marginTop: 20 }}>
            <Link to="/login">{t('common.back')} {t('auth.signIn')}</Link>
          </p>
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
          <h1>{t('auth.forgotPassword')}</h1>
          <p>{t('auth.forgotDesc')}</p>
        </div>
        {error && <div className="auth-error">{error}</div>}
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="email">{t('auth.email')}</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('auth.emailPlaceholder')} required autoFocus />
          </div>
          <button type="submit" className="btn btn-primary btn-full" disabled={isLoading}>
            {isLoading ? <span className="spinner" /> : t('auth.sendReset')}
          </button>
        </form>
        <p className="auth-footer">
          <Link to="/login">{t('common.back')} {t('auth.signIn')}</Link>
        </p>
      </div>
    </div>
  );
}
