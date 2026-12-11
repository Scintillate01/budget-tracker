import { useState, useEffect } from 'react';

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0,
      background: '#c47a1a', color: '#fff', fontSize: 12,
      padding: '6px 16px', textAlign: 'center', zIndex: 9999,
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
    }}>
      <span style={{ fontWeight: 600 }}>Offline</span>
      <span>Running locally — data stored on this device.</span>
    </div>
  );
}
