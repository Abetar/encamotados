export async function revokeLocalPush() {
  if (!('serviceWorker' in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration('/');
  registration?.active?.postMessage({ type: 'CLEAR_PRIVATE_NOTIFICATIONS' });
  const subscription = await registration?.pushManager?.getSubscription();
  if (!subscription) return;
  try { await fetch('/api/push/subscriptions', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: subscription.endpoint }), signal: AbortSignal.timeout(5000) }); }
  finally { await subscription.unsubscribe(); }
}


// Push is handled by the active worker, which may still be the previous version
// while update() resolves. Finish activation before sending the first test.
export async function preparePushTest(registration: ServiceWorkerRegistration) {
  await registration.update();
  const worker = registration.installing ?? registration.waiting;
  if (!worker) {
    if (!registration.active) throw new Error('Las notificaciones aún se están preparando. Intenta de nuevo.');
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => finish(new Error('La actualización tardó demasiado. Recarga la app y repite la prueba.')), 10_000);
    function finish(error?: Error) { clearTimeout(timer); worker!.removeEventListener('statechange', check); error ? reject(error) : resolve(); }
    function check() {
      if (worker!.state === 'activated') finish();
      else if (worker!.state === 'redundant') finish(new Error('No pudimos actualizar las notificaciones. Recarga la app.'));
      else if (worker!.state === 'installed') worker!.postMessage({ type: 'ACTIVATE_UPDATE' });
    }
    worker!.addEventListener('statechange', check); check();
  });
}
