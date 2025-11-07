import CONFIG from './config.js';

const VAPID_PUBLIC_KEY = '<YOUR_VAPID_PUBLIC_KEY>'; 
// --- better: fetch from your API: await fetch(`${CONFIG.BASE_URL}/vapidPublicKey`)

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const outputArray = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; ++i) {
    outputArray[i] = raw.charCodeAt(i);
  }
  return outputArray;
}

export async function initPush(registration) {
  // Example: add toggle button to page header
  const toggle = document.createElement('button');
  toggle.id = 'push-toggle';
  toggle.textContent = 'Enable Notifications';
  document.body.appendChild(toggle);

  // update text according to permission
  function updateUI() {
    if (Notification.permission === 'granted') toggle.textContent = 'Disable Notifications';
    else toggle.textContent = 'Enable Notifications';
  }
  updateUI();

  toggle.addEventListener('click', async () => {
    if (Notification.permission === 'granted') {
      // unsubscribe
      const sub = await registration.pushManager.getSubscription();
      if (sub) {
        await sub.unsubscribe();
        // inform server to remove subscription (POST to your API)
      }
      updateUI();
    } else {
      // request permission & subscribe
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') return alert('Permission not granted');

      const sub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });

      // send subscription to your server so server can push to it
      await fetch(`${CONFIG.BASE_URL}/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sub),
      });
      updateUI();
    }
  });
}
