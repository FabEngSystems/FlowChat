import { useState, useEffect, useCallback, useRef } from 'react';
import { getAllPendingCount, syncPendingMessages } from '../services/db';
import { messageApi } from '../services/api';

/**
 * Hook that tracks online/offline status and provides sync functionality.
 */
export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const wasOffline = useRef(false);

  const refreshPendingCount = useCallback(async () => {
    try {
      const count = await getAllPendingCount();
      setPendingCount(count);
    } catch {
      // Ignore errors
    }
  }, []);

  // Auto-sync pending messages from previous session on mount
  useEffect(() => {
    if (isOnline && pendingCount > 0) {
      const doSync = async () => {
        setSyncing(true);
        try {
          await syncPendingMessages(async (channelId, content) => {
            await messageApi.send(channelId, content);
            return true;
          });
          await refreshPendingCount();
        } catch (err) {
          console.error('Startup sync failed:', err);
        } finally {
          setSyncing(false);
        }
      };
      // Small delay to let socket reconnect first
      const timer = setTimeout(doSync, 1500);
      return () => clearTimeout(timer);
    }
    // Only on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Listen for online/offline events
  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true);
      wasOffline.current = true;
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial count
    refreshPendingCount();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [refreshPendingCount]);

  // Auto-sync when coming back online
  useEffect(() => {
    if (isOnline && wasOffline.current) {
      wasOffline.current = false;

      const autoSync = async () => {
        setSyncing(true);
        try {
          await syncPendingMessages(async (channelId, content) => {
            await messageApi.send(channelId, content);
            return true;
          });
          await refreshPendingCount();
        } catch (err) {
          console.error('Sync failed:', err);
        } finally {
          setSyncing(false);
        }
      };

      // Small delay to let socket reconnect first
      const timer = setTimeout(autoSync, 1500);
      return () => clearTimeout(timer);
    }
  }, [isOnline, refreshPendingCount]);

  // Manual sync trigger
  const sync = useCallback(async () => {
    if (!navigator.onLine) return;
    setSyncing(true);
    try {
      await syncPendingMessages(async (channelId, content) => {
        await messageApi.send(channelId, content);
        return true;
      });
      await refreshPendingCount();
    } catch (err) {
      console.error('Manual sync failed:', err);
    } finally {
      setSyncing(false);
    }
  }, [refreshPendingCount]);

  return {
    isOnline,
    pendingCount,
    syncing,
    refreshPendingCount,
    sync,
  };
}
