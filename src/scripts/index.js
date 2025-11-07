// src/scripts/index.js
import '../styles/styles.css';
import routes from './routes/routes.js';
import UrlParser from './routes/url-parser.js';
import { getOutboxAll, clearOutbox } from './data/idb.js'; // pastikan file ini ada
import { postStory } from './data/api.js'; // fungsi untuk POST story ke API (sesuaikan)

// Registrasi Service Worker & inisialisasi Push (di-load saat window 'load')
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('/scripts/sw.js');
      console.log('ServiceWorker registered:', reg);

      // Jika browser mendukung PushManager, import modul push-notification dan inisialisasi
      if ('PushManager' in window) {
        try {
          const module = await import('./push-notification.js');
          // module.initPush menerima service worker registration
          if (module && typeof module.initPush === 'function') {
            module.initPush(reg);
          }
        } catch (err) {
          console.warn('Could not initialize push-notification module:', err);
        }
      }
    } catch (err) {
      console.error('ServiceWorker registration failed:', err);
    }
  });
}

// Fungsi utama untuk render halaman SPA
async function renderPage() {
  const url = UrlParser.parseActiveUrl();
  const page = routes[url] || routes['/']; // fallback ke halaman home

  const mainContent = document.getElementById('main-content');

  if (document.startViewTransition) {
    document.startViewTransition(async () => {
      mainContent.innerHTML = await page.render();
      await page.afterRender?.();
    });
  } else {
    mainContent.innerHTML = await page.render();
    await page.afterRender?.();
  }

  setActiveNav(url);
  updateNavigation();
}

// Fungsi untuk highlight menu aktif
function setActiveNav(path) {
  const links = document.querySelectorAll('#nav-list a');
  links.forEach((link) => {
    const target = link.getAttribute('href').replace('#', '');
    link.classList.toggle('active', target === path);
  });
}

// Fungsi untuk menampilkan login/register atau logout
function updateNavigation() {
  const token = localStorage.getItem('token');
  const loginLink = document.getElementById('login-link');
  const registerLink = document.getElementById('register-link');
  const logoutLink = document.getElementById('logout-link');

  if (!loginLink || !registerLink || !logoutLink) return;
  if (token) {
    // Jika sudah login
    loginLink.style.display = 'none';
    registerLink.style.display = 'none';
    logoutLink.style.display = 'inline-block';
  } else {
    // Jika belum login
    loginLink.style.display = 'inline-block';
    registerLink.style.display = 'inline-block';
    logoutLink.style.display = 'none';
  }
}

// Event Logout (melalui hash change)
window.addEventListener('hashchange', () => {
  if (window.location.hash === '#/logout') {
    localStorage.removeItem('token');
    alert('Anda telah logout');
    window.location.hash = '/';
    updateNavigation();
  }
});

// Register event listeners untuk navigasi SPA
window.addEventListener('hashchange', renderPage);
window.addEventListener('load', renderPage);

// Drawer untuk mobile (pastikan elemen ada di HTML)
const drawerButton = document.getElementById('drawer-button');
const drawer = document.getElementById('navigation-drawer');
drawerButton?.addEventListener('click', () => drawer?.classList.toggle('open'));

// expose updateNavigation agar bisa dipanggil dari halaman lain
window.updateNavigation = updateNavigation;

// Fungsi Logout (dipakai oleh event click)
function handleLogout() {
  localStorage.removeItem('token'); // hapus token
  alert('Anda telah logout');
  updateNavigation(); // update navbar
  window.location.hash = '/'; // kembali ke halaman utama
}

// Event Listener untuk tombol Logout (mencegah default & panggil handleLogout)
window.addEventListener('click', (event) => {
  if (event.target.matches('a[href="#/logout"]')) {
    event.preventDefault();
    handleLogout();
  }
});

// ======================================================
// Offline → online sync: jika ada data di outbox (IndexedDB), kirim ke API
// ======================================================
async function syncOutbox() {
  try {
    const outbox = await getOutboxAll(); // ambil semua data dari outbox (idb)
    if (!outbox || outbox.length === 0) return;

    console.log('Syncing outbox items:', outbox.length);
    for (const item of outbox) {
      try {
        // sesuaikan postStory dengan format API Anda
        await postStory(item);
      } catch (err) {
        console.error('Failed to sync item, will retry later:', item, err);
      }
    }
    // jika semua berhasil (atau setelah percobaan), bersihkan outbox
    await clearOutbox();
    console.log('Outbox sync finished.');
  } catch (err) {
    console.error('Error during outbox sync:', err);
  }
}

// Ketika koneksi kembali online, jalankan sync
window.addEventListener('online', () => {
  console.log('Network status: online — attempting to sync outbox');
  syncOutbox();
});

// Jika saat startup sudah online, jalankan sync juga
if (navigator.onLine) {
  syncOutbox().catch(err => console.warn('Initial outbox sync error:', err));
}
