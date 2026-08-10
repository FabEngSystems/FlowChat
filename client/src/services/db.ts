// IndexedDB Database Service for offline-first support

const DB_NAME = 'flowchat-offline';
const DB_VERSION = 1;

interface PendingMessage {
  id: string;
  channelId: string;
  content: string;
  createdAt: string;
  status: 'pending' | 'sending' | 'failed';
}

interface OfflineStore {
  channels: {
    key: string;
    value: any;
    timestamp: number;
  };
  messages: {
    key: string; // channelId
    value: any[];
    timestamp: number;
  };
  pendingMessages: PendingMessage;
  settings: {
    key: string;
    value: any;
  };
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains('channels')) {
        const channelStore = db.createObjectStore('channels', { keyPath: 'key' });
        channelStore.createIndex('timestamp', 'timestamp', { unique: false });
      }

      if (!db.objectStoreNames.contains('messages')) {
        const msgStore = db.createObjectStore('messages', { keyPath: 'key' });
        msgStore.createIndex('timestamp', 'timestamp', { unique: false });
      }

      if (!db.objectStoreNames.contains('pendingMessages')) {
        const pendingStore = db.createObjectStore('pendingMessages', { keyPath: 'id' });
        pendingStore.createIndex('channelId', 'channelId', { unique: false });
        pendingStore.createIndex('status', 'status', { unique: false });
      }

      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function getStore(db: IDBDatabase, storeName: string, mode: IDBTransactionMode = 'readonly') {
  const transaction = db.transaction(storeName, mode);
  return transaction.objectStore(storeName);
}

// ========== CHANNELS ==========

export async function saveChannelsOffline(channels: any[]): Promise<void> {
  try {
    const db = await openDB();
    const store = getStore(db, 'channels', 'readwrite');

    await Promise.all(
      channels.map((ch) => {
        return new Promise<void>((resolve, reject) => {
          const req = store.put({
            key: ch._id,
            value: ch,
            timestamp: Date.now(),
          });
          req.onsuccess = () => resolve();
          req.onerror = () => reject(req.error);
        });
      })
    );

    db.close();
  } catch (err) {
    console.warn('📦 Failed to save channels offline:', err);
  }
}

export async function getChannelsOffline(): Promise<any[]> {
  try {
    const db = await openDB();
    const store = getStore(db, 'channels');
    const all: any[] = await new Promise((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result.map((r: any) => r.value));
      req.onerror = () => reject(req.error);
    });
    db.close();
    return all;
  } catch {
    return [];
  }
}

// ========== MESSAGES ==========

export async function saveMessagesOffline(channelId: string, messages: any[]): Promise<void> {
  try {
    const db = await openDB();
    const store = getStore(db, 'messages', 'readwrite');

    await new Promise<void>((resolve, reject) => {
      const req = store.put({
        key: channelId,
        value: messages,
        timestamp: Date.now(),
      });
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });

    db.close();
  } catch (err) {
    console.warn('📦 Failed to save messages offline:', err);
  }
}

export async function getMessagesOffline(channelId: string): Promise<any[]> {
  try {
    const db = await openDB();
    const store = getStore(db, 'messages');
    const result: any = await new Promise((resolve, reject) => {
      const req = store.get(channelId);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result?.value || [];
  } catch {
    return [];
  }
}

// ========== PENDING MESSAGES (Offline Queue) ==========

export async function addPendingMessage(msg: PendingMessage): Promise<void> {
  try {
    const db = await openDB();
    const store = getStore(db, 'pendingMessages', 'readwrite');

    await new Promise<void>((resolve, reject) => {
      const req = store.put(msg);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });

    db.close();
  } catch (err) {
    console.warn('📦 Failed to save pending message:', err);
  }
}

export async function getPendingMessages(): Promise<PendingMessage[]> {
  try {
    const db = await openDB();
    const store = getStore(db, 'pendingMessages');
    const index = store.index('status');
    const all: PendingMessage[] = await new Promise((resolve, reject) => {
      const req = index.getAll('pending');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return all;
  } catch {
    return [];
  }
}

export async function getPendingCountByChannel(channelId: string): Promise<number> {
  try {
    const db = await openDB();
    const store = getStore(db, 'pendingMessages');
    const index = store.index('channelId');
    const all: PendingMessage[] = await new Promise((resolve, reject) => {
      const req = index.getAll(channelId);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return all.filter((m) => m.status === 'pending' || m.status === 'failed').length;
  } catch {
    return 0;
  }
}

export async function getAllPendingCount(): Promise<number> {
  try {
    const db = await openDB();
    const store = getStore(db, 'pendingMessages');
    const all: PendingMessage[] = await new Promise((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return all.filter((m) => m.status === 'pending' || m.status === 'failed').length;
  } catch {
    return 0;
  }
}

export async function updatePendingStatus(id: string, status: 'sending' | 'failed' | 'sent'): Promise<void> {
  try {
    const db = await openDB();
    const store = getStore(db, 'pendingMessages', 'readwrite');

    const existing: PendingMessage | undefined = await new Promise((resolve, reject) => {
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });

    if (existing) {
      if (status === 'sent') {
        // Delete it if sent successfully
        await new Promise<void>((resolve, reject) => {
          const req = store.delete(id);
          req.onsuccess = () => resolve();
          req.onerror = () => reject(req.error);
        });
      } else {
        existing.status = status;
        await new Promise<void>((resolve, reject) => {
          const req = store.put(existing);
          req.onsuccess = () => resolve();
          req.onerror = () => reject(req.error);
        });
      }
    }

    db.close();
  } catch (err) {
    console.warn('📦 Failed to update pending message:', err);
  }
}

export async function clearPendingMessages(): Promise<void> {
  try {
    const db = await openDB();
    const store = getStore(db, 'pendingMessages', 'readwrite');

    await new Promise<void>((resolve, reject) => {
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });

    db.close();
  } catch (err) {
    console.warn('📦 Failed to clear pending messages:', err);
  }
}

// ========== SYNC QUEUE ==========

export async function syncPendingMessages(
  sendFn: (channelId: string, content: string) => Promise<boolean>
): Promise<{ sent: number; failed: number }> {
  const pending = await getPendingMessages();
  let sent = 0;
  let failed = 0;

  for (const msg of pending) {
    await updatePendingStatus(msg.id, 'sending');
    try {
      const success = await sendFn(msg.channelId, msg.content);
      if (success) {
        await updatePendingStatus(msg.id, 'sent');
        sent++;
      } else {
        await updatePendingStatus(msg.id, 'failed');
        failed++;
      }
    } catch {
      await updatePendingStatus(msg.id, 'failed');
      failed++;
    }
  }

  return { sent, failed };
}

// ========== SETTINGS ==========

export async function saveSettingOffline(key: string, value: any): Promise<void> {
  try {
    const db = await openDB();
    const store = getStore(db, 'settings', 'readwrite');
    await new Promise<void>((resolve, reject) => {
      const req = store.put({ key, value });
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch (err) {
    console.warn('📦 Failed to save setting:', err);
  }
}

export async function getSettingOffline<T>(key: string, defaultValue?: T): Promise<T | undefined> {
  try {
    const db = await openDB();
    const store = getStore(db, 'settings');
    const result: any = await new Promise((resolve, reject) => {
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result?.value ?? defaultValue;
  } catch {
    return defaultValue;
  }
}
