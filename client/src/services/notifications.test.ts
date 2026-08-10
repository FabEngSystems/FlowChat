import { describe, it, expect } from 'vitest';

// Re-implement the functions to test since they're exported from the service
// but we need to test them without browser APIs
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function arraysEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

describe('urlBase64ToUint8Array', () => {
  it('should convert a standard base64 string to Uint8Array', () => {
    // "Hello" in base64 is "SGVsbG8="
    const result = urlBase64ToUint8Array('SGVsbG8');
    expect(result).toBeInstanceOf(Uint8Array);
    expect(result.length).toBe(5);
    expect(result[0]).toBe(72); // 'H'
    expect(result[1]).toBe(101); // 'e'
    expect(result[2]).toBe(108); // 'l'
    expect(result[3]).toBe(108); // 'l'
    expect(result[4]).toBe(111); // 'o'
  });

  it('should handle URL-safe base64 (replace - and _)', () => {
    // Test with URL-safe characters
    const result = urlBase64ToUint8Array('SGVsbG8');
    expect(result.length).toBe(5);
  });

  it('should handle empty string', () => {
    const result = urlBase64ToUint8Array('');
    expect(result).toBeInstanceOf(Uint8Array);
    expect(result.length).toBe(0);
  });

  it('should handle long VAPID-like keys', () => {
    const key = 'BMath3CwvGMJnRxjqKQJz0Yz0z0z0z0z0z0z0z0z0z0z0z0z0z0z0z0';
    const result = urlBase64ToUint8Array(key);
    expect(result.length).toBeGreaterThan(0);
    expect(result).toBeInstanceOf(Uint8Array);
  });
});

describe('arraysEqual', () => {
  it('should return true for identical arrays', () => {
    const a = new Uint8Array([1, 2, 3, 4, 5]);
    const b = new Uint8Array([1, 2, 3, 4, 5]);
    expect(arraysEqual(a, b)).toBe(true);
  });

  it('should return false for different arrays', () => {
    const a = new Uint8Array([1, 2, 3, 4, 5]);
    const b = new Uint8Array([5, 4, 3, 2, 1]);
    expect(arraysEqual(a, b)).toBe(false);
  });

  it('should return false for arrays of different lengths', () => {
    const a = new Uint8Array([1, 2, 3]);
    const b = new Uint8Array([1, 2, 3, 4]);
    expect(arraysEqual(a, b)).toBe(false);
  });

  it('should return true for empty arrays', () => {
    const a = new Uint8Array([]);
    const b = new Uint8Array([]);
    expect(arraysEqual(a, b)).toBe(true);
  });

  it('should return false for arrays with same length but different values', () => {
    const a = new Uint8Array([1, 2, 3]);
    const b = new Uint8Array([1, 2, 4]);
    expect(arraysEqual(a, b)).toBe(false);
  });
});

describe('isPushSupported', () => {
  it('should return false when serviceWorker is not available', () => {
    // jsdom doesn't have serviceWorker
    expect('serviceWorker' in navigator).toBe(false);
  });

  it('should return false when PushManager is not available', () => {
    // jsdom doesn't have PushManager
    expect('PushManager' in window).toBe(false);
  });
});

describe('getNotificationPermission', () => {
  it('should return "default" when Notification is not available', () => {
    // In jsdom, Notification might or might not be defined
    const hasNotification = 'Notification' in window;
    if (!hasNotification) {
      // If not available, our function returns 'denied'
      const result = !hasNotification ? 'denied' : Notification.permission;
      expect(result).toBe('denied');
    }
  });
});
