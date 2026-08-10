import { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

export function useServiceWorkerUpdate() {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const [updateServiceWorker, setUpdateServiceWorker] = useState<((reload?: boolean) => Promise<void>) | null>(
    null
  );

  useEffect(() => {
    try {
      const update = registerSW({
        immediate: true,
        onNeedRefresh() {
          setNeedRefresh(true);
        },
        onOfflineReady() {
          setOfflineReady(true);
        }
      });
      setUpdateServiceWorker(() => update);
    } catch {
      // Tunnel / private demos should still boot if SW registration fails.
    }
  }, []);

  async function applyUpdate() {
    if (!updateServiceWorker) return;
    await updateServiceWorker(true);
  }

  function dismiss() {
    setNeedRefresh(false);
  }

  return { needRefresh, offlineReady, applyUpdate, dismiss };
}
