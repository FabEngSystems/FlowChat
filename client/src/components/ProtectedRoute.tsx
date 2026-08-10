import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { t } = useTranslation();
  if (loading) return <div className="loading-page"><div className="spinner-lg" /><p>{t('auth.loading')}</p></div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
