import { fetchStories } from '../../data/api';

export default class HomePage {
  async render() {
    return `
      <section class="container">
        <h1>Home Page</h1>
        <p>
          <!-- Tombol aksesibel dan semantik -->
          <button type="button" class="btn" data-hash="#/add" aria-label="Tambah story baru">+ Tambah Story</button>
          <button type="button" class="btn" data-hash="#/map" aria-label="Lihat peta cerita">Lihat Peta</button>
        </p>
        <div id="stories-list" class="stories-list" aria-live="polite"></div>
      </section>
    `;
  }

  async afterRender() {
    
    const container = document.querySelector('.container');
    container.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-hash]');
      if (!btn) return;
      const hash = btn.getAttribute('data-hash');
      if (hash) {
        location.hash = hash; 
      }
    });

    const dataListContainer = document.getElementById('stories-list');
    const stories = await fetchStories();

    if (!stories.length) {
      dataListContainer.innerHTML = `<p>Tidak ada cerita tersedia atau gagal memuat.</p>`;
      return;
    }

    dataListContainer.innerHTML = stories
      .map(
        (story) => `
        <article class="story-item" role="listitem" tabindex="0" aria-label="Cerita dari ${story.name}">
          <img 
            src="${story.photoUrl}" 
            alt="Foto cerita oleh ${story.name}" 
            class="story-image" 
            loading="lazy" 
          />
          <div class="story-meta">
            <h3>${story.name}</h3>
            <p>${
              story.description
                ? story.description.substring(0, 100) + '...'
                : 'Tidak ada deskripsi'
            }</p>
            <small>Dibuat pada: ${new Date(story.createdAt).toLocaleDateString('id-ID')}</small>
          </div>
        </article>
      `
      )
      .join('');
  }
}
