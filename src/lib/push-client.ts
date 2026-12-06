export async function revokeLocalPush() {
  if (!('serviceWorker' in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration('/');
  registration?.active?.postMessage({ type: 'CLEAR_PRIVATE_NOTIFICATIONS' });
  const subscription = await registration?.pushManager?.getSubscription();
  if (!subscription) return;
  try { await fetch('/api/push/subscriptions', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: subscription.endpoint }), signal: AbortSignal.timeout(5000) }); }
  finally { await subscription.unsubscribe(); }
}
