import { useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { isPushSupported, subscribeToPush } from '../services/notifications';

/**
 * This component initializes push notifications when the user is logged in.
 * It renders nothing — it's a side-effect-only component.
 */
export default function PushInit() {
  const { user } = useAuth();
  const initialized = useRef(false);

  useEffect(() => {
    if (!user) return;
    if (initialized.current) return;
    initialized.current = true;

    // Check if user has previously opted in
    const pushEnabled = localStorage.getItem('flowchat_push_enabled');
    if (pushEnabled !== 'true') return;

    // Small delay to let the page load first
    const timer = setTimeout(async () => {
      if (!isPushSupported()) return;

      try {
        await subscribeToPush();
      } catch (err) {
        console.error('🔔 Push init error:', err);
        // If it fails, don't keep retrying
        localStorage.removeItem('flowchat_push_enabled');
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [user]);

  return null;
}
