var PENDING_GALLERY_LOAD_KEY = 'rishaPendingLoad';
var ADMIN_KEY_STORAGE = 'rishaGalleryAdminKey';

var REGION_NAMES = {
  ramallah: 'Ramallah',
  bethlehem: 'Bethlehem',
  hebron: 'Al-Khalil',
  jaffa: 'Yaffa',
  gaza: 'Gaza',
  beersaba: "Bir Al-Sabi'",
  quds: 'Al-Quds',
  jalil: 'Al-Jalil',
  nablus: 'Nablus',
  lyddramla: 'Al-Lydd & Ramla'
};

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(isoValue) {
  if (!isoValue) return '';
  var normalized = String(isoValue).replace(' ', 'T');
  if (normalized.indexOf('Z') === -1 && normalized.indexOf('+') === -1) {
    normalized += 'Z';
  }
  var d = new Date(normalized);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function getAdminKey() {
  try {
    return (localStorage.getItem(ADMIN_KEY_STORAGE) || '').trim();
  } catch (e) {
    return '';
  }
}

function setAdminKey(value) {
  try {
    if (value) {
      localStorage.setItem(ADMIN_KEY_STORAGE, value);
    } else {
      localStorage.removeItem(ADMIN_KEY_STORAGE);
    }
  } catch (e) { }
}

function hasAdminKey() {
  return !!getAdminKey();
}

function updateAdminButton() { }

async function deleteDesign(item, buttonEl) {
  if (!item || !item.id) return;
  var adminKey = getAdminKey();
  if (!adminKey) {
    alert('Set Admin key first.');
    return;
  }

  var shouldDelete = window.confirm('Delete design #' + item.id + ' by "' + (item.name || 'Anonymous') + '"?');
  if (!shouldDelete) return;

  if (buttonEl) buttonEl.disabled = true;
  try {
    var resp = await fetch('/api/gallery/' + encodeURIComponent(item.id), {
      method: 'DELETE',
      headers: {
        'X-Admin-Key': adminKey
      }
    });

    if (resp.status === 403) {
      setAdminKey('');
      updateAdminButton();
      throw new Error('Admin key rejected. Admin mode was cleared.');
    }
    if (resp.status === 404) {
      throw new Error('Design was already removed.');
    }
    if (!resp.ok) {
      throw new Error('Could not delete design right now.');
    }

    await loadGallery();
  } catch (err) {
    alert(err.message || 'Delete failed.');
  } finally {
    if (buttonEl) buttonEl.disabled = false;
  }
}

async function setOrClearAdminMode() {
  var current = getAdminKey();
  var next = window.prompt(
    'Enter admin key for gallery moderation. Leave empty to clear admin mode.',
    current
  );

  if (next === null) return;
  next = String(next || '').trim();

  if (!next) {
    setAdminKey('');
    updateAdminButton();
    await loadGallery();
    return;
  }

  try {
    var resp = await fetch('/api/gallery/admin/cleanup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Key': next
      },
      body: JSON.stringify({ delete_known_tests: true })
    });

    if (resp.status === 403) {
      throw new Error('Admin key is invalid.');
    }
    if (resp.status === 503) {
      throw new Error('Admin moderation is not configured on this deploy.');
    }
    if (!resp.ok) {
      throw new Error('Could not enable admin mode.');
    }

    setAdminKey(next);
    updateAdminButton();
    var data = await resp.json();
    if (data && typeof data.deleted === 'number' && data.deleted > 0) {
      alert('Removed ' + data.deleted + ' suspicious test entr' + (data.deleted === 1 ? 'y.' : 'ies.'));
    }
    await loadGallery();
  } catch (err) {
    alert(err.message || 'Could not enable admin mode.');
  }
}

function drawPreview(canvas, item) {
  var ctx = canvas.getContext('2d');
  var width = parseInt(item.grid_width, 10);
  var height = parseInt(item.grid_height, 10);
  var data = item.grid_data;

  canvas.width = 400;
  canvas.height = 300;

  ctx.fillStyle = '#fafaf8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (!Array.isArray(data) || !width || !height) return;
  if (data.length !== height) return;

  var pad = 12;
  var scaleX = (canvas.width - pad * 2) / width;
  var scaleY = (canvas.height - pad * 2) / height;
  var scale = Math.max(0.8, Math.min(scaleX, scaleY));
  var drawW = width * scale;
  var drawH = height * scale;
  var ox = (canvas.width - drawW) / 2;
  var oy = (canvas.height - drawH) / 2;

  for (var y = 0; y < height; y++) {
    var row = data[y];
    if (!Array.isArray(row)) continue;
    for (var x = 0; x < width; x++) {
      var color = row[x];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale);
    }
  }
}

var galleryState = {
  items: [],
  limit: 24,
  offset: 0,
  hasMore: false,
  total: 0,
  q: '',
  region: '',
  sort: 'newest',
  loading: false
};

function setLoadMoreVisible(isVisible) {
  var btn = document.getElementById('gallery-load-more');
  if (!btn) return;
  btn.classList.toggle('hidden', !isVisible);
}

function updateGalleryStatus(customMessage) {
  var status = document.getElementById('gallery-status');
  if (!status) return;
  if (customMessage) {
    status.textContent = customMessage;
    return;
  }
  if (!galleryState.items.length) {
    status.textContent = 'No matching designs yet.';
    return;
  }
  status.textContent = 'Showing ' + galleryState.items.length + ' of ' + galleryState.total + ' design' + (galleryState.total === 1 ? '' : 's');
}

function renderGallery(items, append) {
  var grid = document.getElementById('gallery-grid');
  if (!grid) return;
  if (!append) {
    grid.innerHTML = '';
  }

  if (!Array.isArray(items) || items.length === 0) {
    if (!append) updateGalleryStatus('No published designs yet. Publish one from the studio.');
    return;
  }

  items.forEach(function (item) {
    var card = document.createElement('article');
    card.className = 'gallery-card';

    var canvas = document.createElement('canvas');
    canvas.className = 'gallery-card-canvas';
    drawPreview(canvas, item);

    var regionName = REGION_NAMES[item.region] || item.region || 'Unknown region';
    var dateLabel = formatDate(item.created_at);
    var comment = String(item.comment || '').trim();

    var head = document.createElement('div');
    head.className = 'gallery-card-head';
    head.innerHTML =
      '<div class="gallery-card-name">' + escapeHtml(item.name || 'Anonymous') + '</div>' +
      '<div class="gallery-card-meta">' + escapeHtml(regionName) + (dateLabel ? ' - ' + escapeHtml(dateLabel) : '') + '</div>';

    var commentEl = document.createElement('p');
    commentEl.className = 'gallery-card-comment';
    commentEl.textContent = comment || 'No comment.';

    var actions = document.createElement('div');
    actions.className = 'gallery-card-actions';
    if (hasAdminKey()) {
      var deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'text-btn text-btn--danger';
      deleteBtn.textContent = 'Delete';
      deleteBtn.addEventListener('click', function () {
        deleteDesign(item, deleteBtn);
      });
      actions.appendChild(deleteBtn);
    }

    var remixBtn = document.createElement('button');
    remixBtn.type = 'button';
    remixBtn.className = 'text-btn';
    remixBtn.textContent = 'Open in Studio';
    remixBtn.addEventListener('click', function () {
      try {
        localStorage.setItem(PENDING_GALLERY_LOAD_KEY, JSON.stringify(item));
      } catch (e) { }
      window.location.href = '/';
    });
    actions.appendChild(remixBtn);

    card.appendChild(canvas);
    card.appendChild(head);
    card.appendChild(commentEl);
    card.appendChild(actions);
    grid.appendChild(card);
  });
}

function buildGalleryQuery() {
  var params = new URLSearchParams();
  params.set('limit', String(galleryState.limit));
  params.set('offset', String(galleryState.offset));
  if (galleryState.q) params.set('q', galleryState.q);
  if (galleryState.region) params.set('region', galleryState.region);
  if (galleryState.sort) params.set('sort', galleryState.sort);
  return params.toString();
}

async function loadGallery(options) {
  options = options || {};
  var reset = options.reset !== false;
  var status = document.getElementById('gallery-status');
  var loadMoreBtn = document.getElementById('gallery-load-more');
  if (galleryState.loading) return;
  galleryState.loading = true;

  if (reset) {
    galleryState.offset = 0;
    galleryState.items = [];
    galleryState.total = 0;
    galleryState.hasMore = false;
    if (status) status.textContent = 'Loading designs...';
    setLoadMoreVisible(false);
  } else if (status) {
    status.textContent = 'Loading more designs...';
  }

  if (loadMoreBtn) loadMoreBtn.disabled = true;

  try {
    var resp = await fetch('/api/gallery?' + buildGalleryQuery());
    if (!resp.ok) {
      throw new Error('Could not load gallery right now.');
    }
    var data = await resp.json();
    var incoming = Array.isArray(data.items) ? data.items : [];

    if (reset) {
      galleryState.items = incoming.slice();
      renderGallery(incoming, false);
    } else {
      galleryState.items = galleryState.items.concat(incoming);
      renderGallery(incoming, true);
    }

    galleryState.total = typeof data.total === 'number' ? data.total : galleryState.items.length;
    galleryState.hasMore = !!data.has_more;
    galleryState.offset = typeof data.next_offset === 'number' ? data.next_offset : galleryState.items.length;
    updateGalleryStatus();
    setLoadMoreVisible(galleryState.hasMore);
  } catch (err) {
    updateGalleryStatus(err.message || 'Could not load gallery.');
  } finally {
    galleryState.loading = false;
    if (loadMoreBtn) loadMoreBtn.disabled = false;
  }
}

var searchDebounce = null;

document.addEventListener('DOMContentLoaded', function () {
  var searchInput = document.getElementById('gallery-search');
  var regionSelect = document.getElementById('gallery-region-filter');
  var sortSelect = document.getElementById('gallery-sort');
  var loadMoreBtn = document.getElementById('gallery-load-more');

  if (searchInput) {
    searchInput.addEventListener('input', function (e) {
      galleryState.q = String(e.target.value || '').trim();
      if (searchDebounce) clearTimeout(searchDebounce);
      searchDebounce = setTimeout(function () {
        loadGallery({ reset: true });
      }, 220);
    });
  }
  if (regionSelect) {
    regionSelect.addEventListener('change', function (e) {
      galleryState.region = String(e.target.value || '').trim();
      loadGallery({ reset: true });
    });
  }
  if (sortSelect) {
    sortSelect.addEventListener('change', function (e) {
      galleryState.sort = String(e.target.value || 'newest');
      loadGallery({ reset: true });
    });
  }
  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', function () {
      if (!galleryState.hasMore) return;
      loadGallery({ reset: false });
    });
  }

  loadGallery({ reset: true });
});

