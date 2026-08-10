import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { twoFactorApi } from '../services/api';
import { useTranslation } from 'react-i18next';

export default function TwoFactorSetup() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [step, setStep] = useState<'loading' | 'setup' | 'enabled'>('loading');
  const [secret, setSecret] = useState('');
  const [qrCode, setQrCode] = useState('');
  const [otpauthUrl, setOtpauthUrl] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [password, setPassword] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [showDisable, setShowDisable] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadStatus();
  }, []);

  const loadStatus = async () => {
    try {
      const status = await twoFactorApi.status();
      if (status.enabled) {
        setStep('enabled');
      } else {
        setStep('setup');
        await generateSecret();
      }
    } catch {
      setError('Failed to load 2FA status');
      setStep('setup');
    }
  };

  const generateSecret = async () => {
    try {
      const data = await twoFactorApi.generateSecret();
      setSecret(data.secret);
      setQrCode(data.qrCode);
      setOtpauthUrl(data.otpauth_url);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to generate secret');
    }
  };

  const handleEnable = async () => {
    if (verifyCode.length !== 6) return;
    setError('');
    setSuccess('');
    setIsLoading(true);
    try {
      const result = await twoFactorApi.enable(verifyCode);
      setSuccess(result.message);
      setStep('enabled');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to enable 2FA');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDisable = async () => {
    if (!password || disableCode.length !== 6) return;
    setError('');
    setSuccess('');
    setIsLoading(true);
    try {
      const result = await twoFactorApi.disable(password, disableCode);
      setSuccess(result.message);
      setStep('setup');
      setShowDisable(false);
      setPassword('');
      setDisableCode('');
      await generateSecret();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to disable 2FA');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container" style={{ maxWidth: 480 }}>
        <div className="auth-header">
          <div className="auth-logo">
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
              <rect width="40" height="40" rx="10" fill="#6366f1" />
              <path d="M10 12h20v4l-6 6v6l-4-2v-4l-6-6v-4z" fill="white" />
            </svg>
            <span className="auth-logo-text">FlowChat</span>
          </div>
          <h1>{t('twoFactor.title')}</h1>
          <p>{t('twoFactor.subtitle')}</p>
        </div>

        {error && <div className="auth-error">{error}</div>}
        {success && <div className="auth-success">{success}</div>}

        {step === 'setup' && (
          <div className="two-factor-setup">
            <div className="two-factor-steps">
              <div className="two-factor-step">
                <span className="two-factor-step-num">1</span>
                <span>{t('twoFactor.step1')}</span>
              </div>
              <div className="two-factor-step">
                <span className="two-factor-step-num">2</span>
                <span>{t('twoFactor.step2')}</span>
              </div>
              <div className="two-factor-step">
                <span className="two-factor-step-num">3</span>
                <span>{t('twoFactor.step3')}</span>
              </div>
            </div>

            {qrCode && (
              <div className="two-factor-qr">
                <img src={qrCode} alt="QR Code" />
              </div>
            )}

            <div className="two-factor-secret">
              <label>{t('twoFactor.manualCode')}</label>
              <div className="two-factor-secret-value">
                <code>{secret.match(/.{1,4}/g)?.join(' ') || secret}</code>
                <button
                  className="btn-icon"
                  onClick={() => navigator.clipboard.writeText(secret)}
                  title="Copy"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" />
                    <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="form-group">
              <label>{t('twoFactor.verifyCode')}</label>
              <input
                type="text"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                placeholder="000000"
                maxLength={6}
                inputMode="numeric"
                pattern="[0-9]{6}"
                className="two-factor-input"
                autoFocus
              />
            </div>

            <button
              className="btn btn-primary btn-full"
              onClick={handleEnable}
              disabled={isLoading || verifyCode.length !== 6}
            >
              {isLoading ? <span className="spinner" /> : t('twoFactor.enable')}
            </button>
          </div>
        )}

        {step === 'enabled' && (
          <div className="two-factor-enabled">
            <div className="two-factor-enabled-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#9ece6a" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
            </div>
            <h3>{t('twoFactor.enabledTitle')}</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textAlign: 'center' }}>
              {t('twoFactor.enabledDesc')}
            </p>

            {!showDisable ? (
              <button
                className="btn btn-secondary btn-full"
                onClick={() => setShowDisable(true)}
                style={{ marginTop: 16 }}
              >
                {t('twoFactor.disable')}
              </button>
            ) : (
              <div className="two-factor-disable-form">
                <div className="form-group">
                  <label>{t('auth.password')}</label>
                  <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t('auth.passwordPlaceholder')} />
                </div>
                <div className="form-group">
                  <label>{t('twoFactor.authCode')}</label>
                  <input
                    type="text"
                    value={disableCode}
                    onChange={(e) => setDisableCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                    placeholder="000000"
                    maxLength={6}
                    inputMode="numeric"
                    className="two-factor-input"
                  />
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowDisable(false)}>
                    {t('common.cancel')}
                  </button>
                  <button
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    onClick={handleDisable}
                    disabled={isLoading || !password || disableCode.length !== 6}
                  >
                    {isLoading ? <span className="spinner" /> : t('twoFactor.disable')}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <button
          className="btn btn-secondary btn-full"
          onClick={() => navigate('/chat')}
          style={{ marginTop: 16 }}
        >
          {t('common.back')}
        </button>
      </div>
    </div>
  );
}
