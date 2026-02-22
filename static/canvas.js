var REGIONS = {
  ramallah: {
    name: 'Ramallah', arabic: 'رام الله',
    colors: ['#8B0000', '#1a1a1a', '#FFFFFF', '#DAA520'],
    desc: 'Dense red cross-stitch on white linen. One of the oldest continuous styles, matching 1283 CE finds.',
    motifs: [
      'Tall palms — النخل العالي',
      'S-leech — العلقة',
      'Stars — النجوم',
      'Feathered moon — القمر المريّش',
      'Path of gazelles — طريق الغزلان',
      'Rainbow arch — القوس',
    ],
  },
  bethlehem: {
    name: 'Bethlehem', arabic: 'بيت لحم',
    colors: ['#DAA520', '#C0C0C0', '#191970', '#000000'],
    desc: '"The Paris of Palestinian fashion." Gold and silver silk couching on dark fabric.',
    motifs: [
      'Clock / dome — الساعة',
      'Bethlehem star — نجمة بيت لحم',
      'Bethlehem moon — قمر بيت لحم',
      'Tiles of Bethlehem — بلاط بيت لحم',
      'Flower pots',
      'Birds — الطيور',
    ],
  },
  hebron: {
    name: 'Al-Khalil', arabic: 'الخليل',
    colors: ['#6B0000', '#2D5A27', '#4B0082', '#8B4513'],
    desc: 'Dense block-like geometric forms on thick linen. Deep reds and greens. Purple for elders, green for youth.',
    motifs: [
      'Tent of the Pasha — خيمة الباشا',
      'Key of Al-Khalil — مفتاح الخليل',
      'Cypress trees — السروة',
      'Geometric flowers',
      'Feathers — الريش',
      'Rosettes',
    ],
  },
  jaffa: {
    name: 'Yaffa', arabic: 'يافا',
    colors: ['#8B4513', '#A0522D', '#DEB887', '#556B2F'],
    desc: 'Brown-toned coastal palette. Organic shapes reflecting fruit orchards and the sea.',
    motifs: [
      'Cypress with base — السروة مع قاعدة',
      'Orange blossoms — زهر البرتقال',
      'Amulets — حُجُب',
      'Flowers and foliage',
    ],
  },
  gaza: {
    name: 'Gaza', arabic: 'غزة',
    colors: ['#DC143C', '#000000', '#228B22', '#FFFFFF'],
    desc: 'Lighter, delicate embroidery with open spacing. Vibrant colors suited to the coastal climate.',
    motifs: [
      'Necklace — القلادة',
      'Cypress — السروة',
      'Cushion — الوسادة',
      'Scissors — المقص',
      'Coffee bean — حبة القهوة',
      'Fish — السمك',
      'Date palms — النخل',
    ],
  },
  beersaba: {
    name: "Bir Al-Sabi'", arabic: 'بئر السبع',
    colors: ['#00008B', '#8B0000', '#FFFFFF', '#000000'],
    desc: 'Negev Bedouin. Blue for unmarried, red for married. Dense geometric blocks, shinyar-focused.',
    motifs: [
      'Amulets — الحُجُب',
      'Stacked triangles',
      'Arrow patterns',
      'Geometric blocks',
    ],
  },
  quds: {
    name: 'Al-Quds', arabic: 'القدس',
    colors: ['#8B0000', '#DAA520', '#FF6B35', '#228B22'],
    desc: 'Combines Ramallah cross-stitch with Bethlehem couching. Known for patchwork (thob abu qutbeh).',
    motifs: [
      'Eight-pointed stars — النجوم',
      'Patchwork — التشريم',
      'Feathered designs — الريش',
      'Combined regional motifs',
    ],
  },
  jalil: {
    name: 'Al-Jalil', arabic: 'الجليل',
    colors: ['#8B0000', '#2D5A27', '#FFFFFF', '#000000'],
    desc: 'Galilee. Bold red and green geometric on silk. Damascus-influenced, distinct since mid-19th century.',
    motifs: [
      'Bold geometric forms',
      'Red-green contrast patterns',
      'Syrian-influenced designs',
    ],
  },
  nablus: {
    name: 'Nablus', arabic: 'نابلس',
    colors: ['#4A3728', '#8B4513', '#DEB887', '#2F4F2F'],
    desc: 'Restrained, practical embroidery — excessive stitching seen as idle hands. Major trade center for imported fabrics.',
    motifs: [
      'Minimal geometric accents',
      'Practical border patterns',
      'Subtle field motifs',
    ],
  },
  lyddramla: {
    name: 'Al-Lydd & Ramla', arabic: 'اللد والرملة',
    colors: ['#8B0000', '#4B0082', '#DEB887', '#000000'],
    desc: 'Transitional zone between Yaffa and Al-Quds. Signature wine cup motif (كأس النبيذ).',
    motifs: [
      'Wine cup — كأس النبيذ',
      'Transitional geometric forms',
      'Combined coastal-highland motifs',
    ],
  },
};

var state = {
  gridData: [],
  gridWidth: 30,
  gridHeight: 30,
  zoom: 15,
  viewMode: 'cross',
  currentColor: '#8B0000',
  region: 'ramallah',
  isDrawing: false,
  drawMode: 'draw',
  patternInfo: null,
  symmetry: 'none',
  historyStack: [],
  historyIndex: -1,
  panX: 0,
  panY: 0,
  isPanning: false,
  panStartX: 0,
  panStartY: 0,
  spaceDown: false,
  recentColors: [],
};

var canvas, ctx;
var currentImageFile = null;
var RECENT_COLOR_STORAGE_KEY = 'rishaRecentColors';
var MAX_RECENT_COLORS = 5;
var USERNAME_STORAGE_KEY = 'rishaUsername';
var PENDING_GALLERY_LOAD_KEY = 'rishaPendingLoad';
var ADMIN_KEY_STORAGE = 'rishaGalleryAdminKey';
var DMC_LIST = [];
var DMC_BY_HEX = {};
var DMC_NEAREST_CACHE = {};
var REGION_DMC_PALETTE_CACHE = {};

function isValidHexColor(value) {
  return /^#[0-9A-F]{6}$/i.test(value || '');
}

function loadRecentColors() {
  var parsed = [];
  try {
    var raw = localStorage.getItem(RECENT_COLOR_STORAGE_KEY);
    if (raw) parsed = JSON.parse(raw);
  } catch (e) { parsed = []; }

  if (!Array.isArray(parsed)) parsed = [];
  state.recentColors = parsed
    .map(function (c) { return String(c).toUpperCase(); })
    .filter(isValidHexColor)
    .slice(0, MAX_RECENT_COLORS);
}

function persistRecentColors() {
  try {
    localStorage.setItem(RECENT_COLOR_STORAGE_KEY, JSON.stringify(state.recentColors));
  } catch (e) { }
}

function renderRecentColors() {
  var row = document.getElementById('color-history-row');
  var container = document.getElementById('color-history');
  if (!row || !container) return;

  container.innerHTML = '';
  if (!state.recentColors.length) {
    row.classList.add('hidden');
    return;
  }

  state.recentColors.forEach(function (color) {
    var btn = document.createElement('button');
    btn.className = 'swatch-btn';
    btn.style.backgroundColor = color;
    btn.title = 'Recent ' + color;
    if (color.toUpperCase() === String(state.currentColor || '').toUpperCase()) {
      btn.classList.add('swatch-active');
    }
    btn.addEventListener('click', function () {
      setCurrentColor(color, false);
    });
    container.appendChild(btn);
  });

  row.classList.remove('hidden');
}

function pushRecentColor(color) {
  if (!isValidHexColor(color)) return;
  var normalized = color.toUpperCase();
  state.recentColors = state.recentColors.filter(function (c) { return c !== normalized; });
  state.recentColors.unshift(normalized);
  if (state.recentColors.length > MAX_RECENT_COLORS) {
    state.recentColors = state.recentColors.slice(0, MAX_RECENT_COLORS);
  }
  persistRecentColors();
  renderRecentColors();
}

function setCurrentColor(color, trackRecent) {
  if (!isValidHexColor(color)) return;
  state.currentColor = color.toUpperCase();
  var colorInput = document.getElementById('custom-color');
  if (colorInput) colorInput.value = state.currentColor;
  if (trackRecent !== false) {
    pushRecentColor(state.currentColor);
  } else {
    renderRecentColors();
  }
  updateSwatches();
}

function currentRegion() {
  return REGIONS[state.region] || REGIONS.ramallah;
}

function normalizeHexColor(value) {
  var raw = String(value || '').trim();
  if (!raw) return '';
  if (raw.charAt(0) !== '#') raw = '#' + raw;
  return raw.toUpperCase();
}

function initGrid(w, h) {
  var grid = new Array(h);
  for (var y = 0; y < h; y++) {
    grid[y] = new Array(w).fill('');
  }
  return grid;
}

function saveHistory() {
  if (state.historyIndex < state.historyStack.length - 1) {
    state.historyStack = state.historyStack.slice(0, state.historyIndex + 1);
  }
  var snapshot = state.gridData.map(function (row) { return row.slice(); });
  state.historyStack.push(snapshot);
  state.historyIndex++;

  if (state.historyStack.length > 30) {
    state.historyStack.shift();
    state.historyIndex--;
  }
  updateHistoryButtons();
}

function undo() {
  if (state.historyIndex > 0) {
    state.historyIndex--;
    var snapshot = state.historyStack[state.historyIndex];
    state.gridData = snapshot.map(function (row) { return row.slice(); });
    renderCanvas();
    updateHistoryButtons();
  }
}

function redo() {
  if (state.historyIndex < state.historyStack.length - 1) {
    state.historyIndex++;
    var snapshot = state.historyStack[state.historyIndex];
    state.gridData = snapshot.map(function (row) { return row.slice(); });
    renderCanvas();
    updateHistoryButtons();
  }
}

function updateHistoryButtons() {
  var undoBtn = document.getElementById('undo-btn');
  var redoBtn = document.getElementById('redo-btn');
  if (undoBtn) undoBtn.disabled = state.historyIndex <= 0;
  if (redoBtn) redoBtn.disabled = state.historyIndex >= state.historyStack.length - 1;
}

function getMirroredCells(x, y) {
  var cells = [{ x: x, y: y }];
  var sym = state.symmetry;
  if (sym === 'mirror-h' || sym === 'mirror-4') {
    cells.push({ x: state.gridWidth - 1 - x, y: y });
  }
  if (sym === 'mirror-v' || sym === 'mirror-4') {
    cells.push({ x: x, y: state.gridHeight - 1 - y });
  }
  if (sym === 'mirror-4') {
    cells.push({ x: state.gridWidth - 1 - x, y: state.gridHeight - 1 - y });
  }
  var seen = {};
  return cells.filter(function (c) {
    var key = c.x + ',' + c.y;
    if (seen[key]) return false;
    seen[key] = true;
    return true;
  });
}

function renderCanvas() {
  if (!canvas || !ctx) return;
  var gd = state.gridData, w = state.gridWidth, h = state.gridHeight, z = state.zoom, vm = state.viewMode;

  var dpr = window.devicePixelRatio || 1;
  canvas.width = w * z * dpr;
  canvas.height = h * z * dpr;
  canvas.style.width = w * z + 'px';
  canvas.style.height = h * z + 'px';

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w * z, h * z);

  // Apply pan via CSS transform so we don't clip the canvas DOM size
  canvas.style.transform = 'translate(' + state.panX + 'px, ' + state.panY + 'px)';

  ctx.fillStyle = '#FAFAF8';
  ctx.fillRect(0, 0, w * z, h * z);

  for (var y = 0; y <= h; y++) {
    if (y % 10 === 0) {
      ctx.strokeStyle = '#D0D0C8';
      ctx.lineWidth = 1.5;
    } else {
      ctx.strokeStyle = '#E8E7E4';
      ctx.lineWidth = 1;
    }
    ctx.beginPath(); ctx.moveTo(0, y * z); ctx.lineTo(w * z, y * z); ctx.stroke();
  }
  for (var x = 0; x <= w; x++) {
    if (x % 10 === 0) {
      ctx.strokeStyle = '#D0D0C8';
      ctx.lineWidth = 1.5;
    } else {
      ctx.strokeStyle = '#E8E7E4';
      ctx.lineWidth = 1;
    }
    ctx.beginPath(); ctx.moveTo(x * z, 0); ctx.lineTo(x * z, h * z); ctx.stroke();
  }

  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      var color = gd[y] && gd[y][x];
      if (!color) continue;
      if (vm === 'block') {
        ctx.fillStyle = color;
        ctx.fillRect(x * z, y * z, z, z);
      } else {
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1.5, z / 5);
        ctx.lineCap = 'round';
        var pad = z * 0.2;
        ctx.beginPath(); ctx.moveTo(x * z + pad, y * z + pad); ctx.lineTo((x + 1) * z - pad, (y + 1) * z - pad); ctx.stroke();
        ctx.beginPath(); ctx.moveTo((x + 1) * z - pad, y * z + pad); ctx.lineTo(x * z + pad, (y + 1) * z - pad); ctx.stroke();
      }
    }
  }

  if (state.symmetry !== 'none') {
    ctx.save();
    ctx.strokeStyle = 'rgba(70, 90, 200, 0.28)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    if (state.symmetry === 'mirror-h' || state.symmetry === 'mirror-4') {
      var midX = (w / 2) * z;
      ctx.beginPath(); ctx.moveTo(midX, 0); ctx.lineTo(midX, h * z); ctx.stroke();
    }
    if (state.symmetry === 'mirror-v' || state.symmetry === 'mirror-4') {
      var midY = (h / 2) * z;
      ctx.beginPath(); ctx.moveTo(0, midY); ctx.lineTo(w * z, midY); ctx.stroke();
    }
    ctx.restore();
  }

  // Update Tiling Preview
  var tileCanvas = document.getElementById('tiling-preview-canvas');
  if (tileCanvas) {
    var tctx = tileCanvas.getContext('2d', { alpha: false });
    var tw = tileCanvas.width;
    var th = tileCanvas.height;
    tctx.fillStyle = '#fafaf8';
    tctx.fillRect(0, 0, tw, th);

    // We want to fit 2x2 or 3x3 tiles, let's determine best fit
    var minRep = Math.min(Math.floor(tw / w), Math.floor(th / h));
    var tz = Math.max(1, Math.min(minRep, 3)); // 1 to 3 pixel size for preview

    var gridPxW = w * tz;
    var gridPxH = h * tz;

    var repsX = Math.ceil(tw / gridPxW);
    var repsY = Math.ceil(th / gridPxH);

    for (var ry = 0; ry < repsY; ry++) {
      for (var rx = 0; rx < repsX; rx++) {
        var offsetX = rx * gridPxW;
        var offsetY = ry * gridPxH;

        for (var y = 0; y < h; y++) {
          var row = gd[y];
          if (!row) continue;
          for (var x = 0; x < w; x++) {
            var color = row[x];
            if (!color) continue;
            tctx.fillStyle = color;
            tctx.fillRect(offsetX + (x * tz), offsetY + (y * tz), tz, tz);
          }
        }
      }
    }
  }
}

function getGridCoords(e) {
  var rect = canvas.getBoundingClientRect();
  var dpr = window.devicePixelRatio || 1;
  var scaleX = canvas.width / (rect.width * dpr);
  var scaleY = canvas.height / (rect.height * dpr);

  // Since CSS transform moves the rect natively, we just read raw clientX/Y deltas!
  var x = (e.clientX - rect.left) * scaleX;
  var y = (e.clientY - rect.top) * scaleY;

  return {
    x: Math.floor(x / state.zoom),
    y: Math.floor(y / state.zoom)
  };
}

function updateCell(x, y, mode) {
  var cells = getMirroredCells(x, y);
  var changed = false;
  cells.forEach(function (c) {
    if (c.x < 0 || c.x >= state.gridWidth || c.y < 0 || c.y >= state.gridHeight) return;
    var newColor = mode === 'draw' ? state.currentColor : '';
    if (state.gridData[c.y][c.x] !== newColor) {
      state.gridData[c.y][c.x] = newColor;
      changed = true;
    }
  });
  if (changed) renderCanvas();
}

function onPointerDown(e) {
  if (state.spaceDown || e.button === 1) { // Middle click or spacebar
    state.isPanning = true;
    state.panStartX = e.clientX - state.panX;
    state.panStartY = e.clientY - state.panY;
    canvas.setPointerCapture(e.pointerId);
    return;
  }
  state.isDrawing = true;
  var c = getGridCoords(e);
  if (c.x >= 0 && c.x < state.gridWidth && c.y >= 0 && c.y < state.gridHeight) {
    var existing = state.gridData[c.y][c.x];
    state.drawMode = (existing && existing === state.currentColor) ? 'erase' : 'draw';
    updateCell(c.x, c.y, state.drawMode);
  }
  canvas.setPointerCapture(e.pointerId);
}
function onPointerMove(e) {
  if (state.isPanning) {
    state.panX = e.clientX - state.panStartX;
    state.panY = e.clientY - state.panStartY;
    clampPan();
    renderCanvas();
    return;
  }
  if (!state.isDrawing) return;
  var c = getGridCoords(e);
  updateCell(c.x, c.y, state.drawMode);
}
function onPointerUp(e) {
  if (state.isPanning) {
    state.isPanning = false;
  } else if (state.isDrawing) {
    state.isDrawing = false;
    saveHistory();
  }
  canvas.releasePointerCapture(e.pointerId);
}

function updateSwatches() {
  var container = document.getElementById('swatch-container');
  container.innerHTML = '';
  var colors = getRegionPaletteColors();
  colors.forEach(function (color) {
    var btn = document.createElement('button');
    btn.className = 'swatch-btn';
    btn.style.backgroundColor = color;
    var dmc = getDmcEntryForHex(color);
    btn.title = dmc ? ('DMC ' + dmc.code + ' - ' + dmc.name + ' (' + color + ')') : color;
    if (color === state.currentColor) btn.classList.add('swatch-active');
    btn.addEventListener('click', function () {
      setCurrentColor(color, true);
    });
    container.appendChild(btn);
  });
  var pip = document.querySelector('.cc-pip');
  if (pip) pip.style.background = state.currentColor;
  renderRecentColors();
}

function updateRegionTint() {
  var palette = getRegionPaletteColors();
  var primary = palette[0] || currentRegion().colors[0];
  var r = parseInt(primary.slice(1, 3), 16);
  var g = parseInt(primary.slice(3, 5), 16);
  var b = parseInt(primary.slice(5, 7), 16);
  var root = document.documentElement.style;
  root.setProperty('--region-r', r);
  root.setProperty('--region-g', g);
  root.setProperty('--region-b', b);
}

function updateRegionInfo() {
  var regionId = state.region;
  var region = currentRegion();
  var el = document.getElementById('region-info');
  var dots = getRegionPaletteColors().map(function (c) {
    return '<span class="region-dot" style="background:' + c + '"></span>';
  }).join('');
  el.innerHTML =
    '<img class="region-img" src="/static/img/' + regionId + '.jpg" alt="' + region.name + ' style">' +
    '<div class="region-meta">' +
    '<div class="region-dots">' + dots + '</div>' +
    '<div class="region-desc">' + region.desc + '</div>' +
    '</div>';
  updateRegionTint();
}

function populateMotifs() {
  var sel = document.getElementById('motif-select');
  var region = currentRegion();
  sel.innerHTML = '<option value="">Any traditional motif</option>';
  region.motifs.forEach(function (m) {
    var opt = document.createElement('option');
    opt.value = m;
    opt.textContent = m;
    sel.appendChild(opt);
  });
}

function getActiveTab(groupId) {
  var active = document.querySelector('#' + groupId + ' .tab--on');
  return active ? active.dataset.value : '';
}

function setupTabGroup(groupId) {
  document.querySelectorAll('#' + groupId + ' .tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('#' + groupId + ' .tab').forEach(function (b) { b.classList.remove('tab--on'); });
      btn.classList.add('tab--on');
    });
  });
}

function handleImageFile(file) {
  currentImageFile = file;
  showImagePreview(file);
}

function showImagePreview(file) {
  var reader = new FileReader();
  reader.onload = function () {
    document.getElementById('img-preview').src = reader.result;
    document.getElementById('img-preview-wrap').classList.remove('hidden');
    document.getElementById('drop-prompt').classList.add('hidden');
  };
  reader.readAsDataURL(file);
}

function clearImagePreview() {
  currentImageFile = null;
  var fileInput = document.getElementById('reference-image');
  fileInput.value = '';
  document.getElementById('img-preview-wrap').classList.add('hidden');
  document.getElementById('drop-prompt').classList.remove('hidden');
  document.getElementById('img-preview').src = '';
}

function readFileAsBase64(file) {
  return new Promise(function (resolve, reject) {
    var reader = new FileReader();
    reader.onload = function () { resolve(reader.result.split(',')[1]); };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function hexToRgb(h) {
  var c = parseInt(h.slice(1), 16);
  return [(c >> 16) & 255, (c >> 8) & 255, c & 255];
}

function rgb2lab(rgb) {
  var r = rgb[0] / 255, g = rgb[1] / 255, b = rgb[2] / 255;
  r = r > 0.04045 ? Math.pow((r + 0.055) / 1.055, 2.4) : r / 12.92;
  g = g > 0.04045 ? Math.pow((g + 0.055) / 1.055, 2.4) : g / 12.92;
  b = b > 0.04045 ? Math.pow((b + 0.055) / 1.055, 2.4) : b / 12.92;

  var x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047;
  var y = (r * 0.2126 + g * 0.7152 + b * 0.0722) / 1.00000;
  var z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;

  x = x > 0.008856 ? Math.pow(x, 1 / 3) : (7.787 * x) + 16 / 116;
  y = y > 0.008856 ? Math.pow(y, 1 / 3) : (7.787 * y) + 16 / 116;
  z = z > 0.008856 ? Math.pow(z, 1 / 3) : (7.787 * z) + 16 / 116;

  return [(116 * y) - 16, 500 * (x - y), 200 * (y - z)];
}

function colorDistanceLab(lab1, lab2) {
  var dl = lab1[0] - lab2[0];
  var da = lab1[1] - lab2[1];
  var db = lab1[2] - lab2[2];
  return Math.sqrt(dl * dl + da * da + db * db);
}

function findClosestDmcEntry(r, g, b) {
  if (!DMC_LIST.length) return null;
  var targetLab = rgb2lab([r, g, b]);
  var minD = Infinity;
  var closest = DMC_LIST[0];
  for (var i = 0; i < DMC_LIST.length; i++) {
    var d = colorDistanceLab(targetLab, DMC_LIST[i].lab);
    if (d < minD) {
      minD = d;
      closest = DMC_LIST[i];
    }
  }
  return closest;
}

function getDmcEntryForHex(hexColor) {
  var normalized = normalizeHexColor(hexColor);
  if (!isValidHexColor(normalized) || !DMC_LIST.length) return null;
  if (DMC_BY_HEX[normalized]) return DMC_BY_HEX[normalized];
  if (DMC_NEAREST_CACHE[normalized]) return DMC_NEAREST_CACHE[normalized];
  var rgb = hexToRgb(normalized);
  var closest = findClosestDmcEntry(rgb[0], rgb[1], rgb[2]);
  if (closest) DMC_NEAREST_CACHE[normalized] = closest;
  return closest;
}

function getRegionPaletteColors() {
  var region = currentRegion();
  if (!region || !Array.isArray(region.colors)) return [];
  if (!DMC_LIST.length) return region.colors;

  var cacheKey = state.region + '|' + region.colors.join(',');
  if (REGION_DMC_PALETTE_CACHE[cacheKey]) return REGION_DMC_PALETTE_CACHE[cacheKey].slice();

  var seen = {};
  var mapped = [];
  for (var i = 0; i < region.colors.length; i++) {
    var entry = getDmcEntryForHex(region.colors[i]);
    var hex = entry ? entry.hex : normalizeHexColor(region.colors[i]);
    if (!isValidHexColor(hex) || seen[hex]) continue;
    seen[hex] = true;
    mapped.push(hex);
  }
  REGION_DMC_PALETTE_CACHE[cacheKey] = mapped.length ? mapped.slice() : region.colors.slice();
  return REGION_DMC_PALETTE_CACHE[cacheKey].slice();
}

function loadDmcPalette() {
  return fetch('/static/dmc_list.json', { cache: 'no-cache' })
    .then(function (resp) {
      if (!resp.ok) throw new Error('DMC palette file missing');
      return resp.json();
    })
    .then(function (raw) {
      DMC_LIST = [];
      DMC_BY_HEX = {};
      DMC_NEAREST_CACHE = {};
      REGION_DMC_PALETTE_CACHE = {};

      Object.keys(raw || {}).forEach(function (key) {
        var item = raw[key] || {};
        var code = String(item.number || key || '').toUpperCase();
        var name = String(item.readableName || item.name || code || '').trim();
        var hex = normalizeHexColor(item.hex || '');
        if (!code || !isValidHexColor(hex)) return;
        var rgb = hexToRgb(hex);
        var entry = {
          code: code,
          name: name || code,
          hex: hex,
          lab: rgb2lab(rgb),
        };
        DMC_LIST.push(entry);
        if (!DMC_BY_HEX[hex]) DMC_BY_HEX[hex] = entry;
      });
    })
    .catch(function () {
      DMC_LIST = [];
      DMC_BY_HEX = {};
      DMC_NEAREST_CACHE = {};
      REGION_DMC_PALETTE_CACHE = {};
    });
}

function findClosestColor(r, g, b, hexColors) {
  var targetLab = rgb2lab([r, g, b]);
  var minD = Infinity;
  var closest = hexColors[0];
  for (var i = 0; i < hexColors.length; i++) {
    var pltLab = rgb2lab(hexToRgb(hexColors[i]));
    var d = colorDistanceLab(targetLab, pltLab);
    if (d < minD) {
      minD = d;
      closest = hexColors[i];
    }
  }
  return closest;
}

function processImageToGrid(imgSrc, reqW, reqH) {
  return new Promise(function (resolve, reject) {
    var img = new Image();
    img.crossOrigin = "Anonymous";
    img.onload = function () {
      // Keep generation output locked to the user-requested grid dimensions.
      var finalW = reqW;
      var finalH = reqH;

      state.gridWidth = finalW;
      state.gridHeight = finalH;
      document.getElementById('grid-width').value = finalW;
      document.getElementById('width-val').value = finalW;
      document.getElementById('grid-height').value = finalH;
      document.getElementById('height-val').value = finalH;

      var offCanvas = document.createElement('canvas');
      offCanvas.width = img.width;
      offCanvas.height = img.height;
      var octx = offCanvas.getContext('2d', { willReadFrequently: true });
      octx.drawImage(img, 0, 0, img.width, img.height);

      var gridData = initGrid(finalW, finalH);
      var colors = getRegionPaletteColors();
      var useDmcPalette = DMC_LIST.length > 0;
      var dmcColorCache = {};

      var cellW = img.width / finalW;
      var cellH = img.height / finalH;

      var whiteLab = rgb2lab([255, 255, 255]);

      for (var y = 0; y < finalH; y++) {
        for (var x = 0; x < finalW; x++) {
          // Calculate source bounding box mapped to this cell
          var sx = Math.floor(x * cellW);
          var sy = Math.floor(y * cellH);
          var sw = Math.max(1, Math.floor(cellW));
          var sh = Math.max(1, Math.floor(cellH));

          var imgData = octx.getImageData(sx, sy, sw, sh).data;
          var rSum = 0, gSum = 0, bSum = 0, aSum = 0;
          var pixelCount = sw * sh;

          for (var i = 0; i < imgData.length; i += 4) {
            rSum += imgData[i];
            gSum += imgData[i + 1];
            bSum += imgData[i + 2];
            aSum += imgData[i + 3];
          }

          var avgA = aSum / pixelCount;
          var avgR = rSum / pixelCount;
          var avgG = gSum / pixelCount;
          var avgB = bSum / pixelCount;

          // Drop pixels that are highly transparent or very close to pure white in perceptual space
          if (avgA < 128 || colorDistanceLab(rgb2lab([avgR, avgG, avgB]), whiteLab) < 15) {
            continue;
          }

          if (useDmcPalette) {
            var cacheKey = Math.round(avgR) + ',' + Math.round(avgG) + ',' + Math.round(avgB);
            if (!dmcColorCache[cacheKey]) {
              var closestDmc = findClosestDmcEntry(avgR, avgG, avgB);
              dmcColorCache[cacheKey] = closestDmc ? closestDmc.hex : findClosestColor(avgR, avgG, avgB, colors);
            }
            gridData[y][x] = dmcColorCache[cacheKey];
          } else {
            gridData[y][x] = findClosestColor(avgR, avgG, avgB, colors);
          }
        }
      }
      resolve(gridData);
    };
    img.onerror = reject;
    img.src = imgSrc;
  });
}

function morphToGrid(targetGrid) {
  var isMorphing = true;
  var revealQueue = [];

  // Create a randomized order of coordinates, slightly biased towards center out
  // or a smooth sweep. Let's do a left-to-right sweep with some randomness.
  for (var y = 0; y < state.gridHeight; y++) {
    for (var x = 0; x < state.gridWidth; x++) {
      revealQueue.push({ x: x, y: y, weight: x + (Math.random() * 20) });
    }
  }
  revealQueue.sort(function (a, b) { return a.weight - b.weight; });

  // Clear the chaotic loading animation
  state.gridData = initGrid(state.gridWidth, state.gridHeight);

  var batchSize = Math.max(10, Math.floor(revealQueue.length / 30));

  function morphStep() {
    if (!isMorphing) return;

    for (var i = 0; i < batchSize; i++) {
      if (revealQueue.length === 0) {
        isMorphing = false;
        break;
      }
      var cell = revealQueue.shift();
      state.gridData[cell.y][cell.x] = targetGrid[cell.y][cell.x];
    }

    renderCanvas();
    if (isMorphing) {
      requestAnimationFrame(morphStep);
    }
  }
  morphStep();
}

function formatHistoryTime(iso) {
  if (!iso) return '';
  var d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  var hh = String(d.getHours()).padStart(2, '0');
  var mm = String(d.getMinutes()).padStart(2, '0');
  return hh + ':' + mm;
}

function makeSnapshotName(source) {
  var d = new Date();
  var yyyy = String(d.getFullYear());
  var mm = String(d.getMonth() + 1).padStart(2, '0');
  var dd = String(d.getDate()).padStart(2, '0');
  var hh = String(d.getHours()).padStart(2, '0');
  var min = String(d.getMinutes()).padStart(2, '0');
  var prefix = source === 'manual' ? 'Design' : 'Generated';
  return prefix + ' ' + yyyy + '-' + mm + '-' + dd + ' ' + hh + ':' + min;
}

function renderPatternHistory() {
  var container = document.getElementById('pattern-history');
  var empty = document.getElementById('pattern-history-empty');
  if (!container) return;

  var history = [];
  try {
    var raw = localStorage.getItem('rishaGridHistory');
    if (raw) history = JSON.parse(raw);
  } catch (e) { console.warn(e); }

  if (!Array.isArray(history)) history = [];
  history = history.filter(function (item) {
    return item && item.imgSrc && item.width && item.height;
  });

  container.innerHTML = '';
  if (history.length > 0) {
    container.classList.remove('hidden');
    if (empty) empty.classList.add('hidden');
    history.forEach(function (item) {
      var historyItem = document.createElement('button');
      historyItem.type = 'button';
      historyItem.className = 'history-item';

      var label = item.label || item.name || (item.source === 'manual' ? 'Saved design' : 'Generated design');

      var img = document.createElement('img');
      img.className = 'history-thumb';
      img.src = item.imgSrc;
      img.title = label + ' - ' + item.width + 'x' + item.height;

      var nameEl = document.createElement('span');
      nameEl.className = 'history-name';
      nameEl.textContent = label;

      var meta = document.createElement('span');
      meta.className = 'history-meta';
      var sourceLabel = item.source === 'manual' ? 'Saved' : 'Generated';
      meta.textContent = sourceLabel + (formatHistoryTime(item.savedAt) ? ' - ' + formatHistoryTime(item.savedAt) : '');

      historyItem.onclick = function () {
        if (!confirm('Load this past pattern? Discards current canvas.')) return;
        if (!item.data || !Array.isArray(item.data)) {
          alert('This thumbnail is from an older session and cannot fully reload the grid.');
          return;
        }
        state.gridWidth = item.width;
        state.gridHeight = item.height;
        document.getElementById('grid-width').value = state.gridWidth;
        document.getElementById('width-val').value = state.gridWidth;
        document.getElementById('grid-height').value = state.gridHeight;
        document.getElementById('height-val').value = state.gridHeight;
        state.gridData = item.data.map(function (row) { return row.slice(); });
        if (item.name && item.desc) {
          state.patternInfo = { name: item.name, description: item.desc };
          document.getElementById('info-name').textContent = item.name;
          document.getElementById('info-desc').textContent = item.desc;
          document.getElementById('info-panel').classList.remove('hidden');
        } else if (item.label) {
          state.patternInfo = {
            name: item.label,
            description: item.source === 'manual' ? 'Saved canvas snapshot.' : 'Saved generated pattern.'
          };
          document.getElementById('info-name').textContent = state.patternInfo.name;
          document.getElementById('info-desc').textContent = state.patternInfo.description;
          document.getElementById('info-panel').classList.remove('hidden');
        } else {
          state.patternInfo = null;
          document.getElementById('info-panel').classList.add('hidden');
        }
        saveHistory();
        renderCanvas();
        autoFitZoom();
      };
      historyItem.appendChild(img);
      historyItem.appendChild(nameEl);
      historyItem.appendChild(meta);
      container.appendChild(historyItem);
    });
  } else {
    container.classList.add('hidden');
    if (empty) empty.classList.remove('hidden');
  }
}

function resizeGrid(newW, newH) {
  var newGrid = initGrid(newW, newH);
  var minW = Math.min(state.gridWidth, newW);
  var minH = Math.min(state.gridHeight, newH);

  for (var y = 0; y < minH; y++) {
    for (var x = 0; x < minW; x++) {
      newGrid[y][x] = state.gridData[y][x];
    }
  }

  state.gridWidth = newW;
  state.gridHeight = newH;
  state.gridData = newGrid;
  saveHistory();
  renderCanvas();
}

function autoFitZoom() {
  var viewport = document.querySelector('.canvas-area');
  if (!viewport) return;

  var wrapW = viewport.clientWidth - 40; // Add padding
  var wrapH = viewport.clientHeight - 40;

  // Calculate ideal zoom to fit both width and height
  var zoomW = Math.floor(wrapW / state.gridWidth);
  var zoomH = Math.floor(wrapH / state.gridHeight);

  var bestZoom = Math.min(zoomW, zoomH);
  bestZoom = Math.max(2, Math.min(40, bestZoom)); // clamp

  state.zoom = bestZoom;
  state.panX = 0;
  state.panY = 0;

  var zVal = document.getElementById('zoom-display');
  if (zVal) zVal.textContent = state.zoom;
  renderCanvas();
}

var abortController = null;
var GENERATE_MAX_RETRIES = 2;
var GENERATE_RETRY_DELAY_MS = 2000;

async function fetchWithRetry(url, options, textEl) {
  var lastErr = null;
  for (var attempt = 1; attempt <= GENERATE_MAX_RETRIES + 1; attempt++) {
    if (options.signal && options.signal.aborted) throw new DOMException('Aborted', 'AbortError');

    try {
      var resp = await fetch(url, options);
      if (resp.ok) return resp;

      var body = await resp.json().catch(function () { return { detail: resp.statusText }; });
      var isRetryable = resp.status === 503 || resp.status === 429 || (body && body.retryable);

      if (isRetryable && attempt <= GENERATE_MAX_RETRIES) {
        lastErr = new Error(body.detail || 'Server busy');
        if (textEl) textEl.textContent = 'Retrying (' + attempt + '/' + GENERATE_MAX_RETRIES + ')...';
        await new Promise(function (r) { setTimeout(r, GENERATE_RETRY_DELAY_MS * attempt); });
        continue;
      }

      throw new Error(body.detail || 'Generation failed');
    } catch (err) {
      if (err.name === 'AbortError') throw err;

      if (attempt <= GENERATE_MAX_RETRIES && err.message !== 'Generation failed') {
        lastErr = err;
        if (textEl) textEl.textContent = 'Retrying (' + attempt + '/' + GENERATE_MAX_RETRIES + ')...';
        await new Promise(function (r) { setTimeout(r, GENERATE_RETRY_DELAY_MS * attempt); });
        continue;
      }
      throw lastErr || err;
    }
  }
  throw lastErr || new Error('Generation failed after retries');
}

async function handleGenerate() {
  var btn = document.getElementById('generate-btn');
  var textEl = document.getElementById('generate-text');
  var errorArea = document.getElementById('error-area');
  var spinner = document.getElementById('generate-spinner');

  if (abortController) {
    abortController.abort();
  }
  abortController = new AbortController();
  var generationSucceeded = false;

  btn.disabled = true;
  textEl.textContent = 'Generating...';
  spinner.classList.remove('hidden');
  errorArea.classList.add('hidden');
  errorArea.textContent = '';

  var reqW = parseInt(document.getElementById('grid-width').value, 10);
  var reqH = parseInt(document.getElementById('grid-height').value, 10);

  var motifSel = document.getElementById('motif-select');
  var body = {
    prompt: document.getElementById('description').value.trim(),
    width: reqW,
    height: reqH,
    region: state.region,
    motif: motifSel.value,
    repeat: getActiveTab('repeat-tabs'),
    flow: getActiveTab('flow-tabs'),
    density: getActiveTab('density-tabs'),
    colors: getRegionPaletteColors(),
  };

  if (currentImageFile) {
    body.image_base64 = await readFileAsBase64(currentImageFile);
    body.mime_type = currentImageFile.type;
  }

  var isAnimating = true;
  var palette = getRegionPaletteColors();

  var threads = [];
  for (var i = 0; i < 5; i++) {
    threads.push({
      x: Math.floor(Math.random() * state.gridWidth),
      y: Math.floor(Math.random() * state.gridHeight),
      dx: Math.random() > 0.5 ? 1 : -1,
      color: palette[Math.floor(Math.random() * palette.length)]
    });
  }

  function magicAnimation() {
    if (!isAnimating) return;

    for (var y = 0; y < state.gridHeight; y++) {
      for (var x = 0; x < state.gridWidth; x++) {
        if (state.gridData[y][x] && Math.random() > 0.995) {
          state.gridData[y][x] = '';
        }
      }
    }

    threads.forEach(function (t) {
      state.gridData[t.y][t.x] = t.color;

      t.x += t.dx;
      t.y += (Math.random() > 0.5 ? 1 : -1) * Math.floor(Math.random() * 2);

      if (t.x < 0) { t.x = 0; t.dx = 1; }
      if (t.x >= state.gridWidth) { t.x = state.gridWidth - 1; t.dx = -1; }
      if (t.y < 0) t.y = 0;
      if (t.y >= state.gridHeight) t.y = state.gridHeight - 1;

      if (Math.random() > 0.98) t.color = palette[Math.floor(Math.random() * palette.length)];
    });

    renderCanvas();

    setTimeout(function () {
      if (isAnimating) requestAnimationFrame(magicAnimation);
    }, 40);
  }
  magicAnimation();

  try {
    var resp = await fetchWithRetry('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: abortController.signal
    }, textEl);

    var data = await resp.json();

    state.gridWidth = reqW;
    state.gridHeight = reqH;
    document.getElementById('grid-width').value = reqW;
    document.getElementById('width-val').value = reqW;
    document.getElementById('grid-height').value = reqH;
    document.getElementById('height-val').value = reqH;

    if (data.imageBase64) {
      if (data.name || data.description) {
        state.patternInfo = {
          name: data.name || 'Custom Motif',
          description: data.description || 'Generated based on your parameters.'
        };
        document.getElementById('info-name').textContent = state.patternInfo.name;
        document.getElementById('info-desc').textContent = state.patternInfo.description;
        document.getElementById('info-panel').classList.remove('hidden');
      }
      var imgSrc = 'data:' + (data.mimeType || 'image/png') + ';base64,' + data.imageBase64;
      var finalGridData = await processImageToGrid(imgSrc, state.gridWidth, state.gridHeight);
      isAnimating = false;
      autoFitZoom();
      morphToGrid(finalGridData);
    } else {
      isAnimating = false;
      state.gridData = initGrid(state.gridWidth, state.gridHeight);
      autoFitZoom();
      renderCanvas();
    }

    state.patternInfo = { name: data.patternName || '', description: data.description || '' };
    var infoPanel = document.getElementById('info-panel');
    if (state.patternInfo.name) {
      document.getElementById('info-name').textContent = state.patternInfo.name;
      document.getElementById('info-desc').textContent = state.patternInfo.description;
      infoPanel.classList.remove('hidden');
    } else {
      infoPanel.classList.add('hidden');
    }
    generationSucceeded = true;

  } catch (err) {
    isAnimating = false;
    if (err.name === 'AbortError') {
      return;
    }
    errorArea.textContent = err.message;
    errorArea.classList.remove('hidden');
    renderCanvas();
  } finally {
    btn.disabled = false;
    textEl.textContent = 'Generate';
    spinner.classList.add('hidden');
    saveHistory();

    if (generationSucceeded) {
      setTimeout(function () {
        saveThumbnailToHistory('generated');
      }, 600);
    }
  }
}

function saveThumbnailToHistory(source, customLabel) {
  var history = [];
  try {
    var storedHistory = localStorage.getItem('rishaGridHistory');
    if (storedHistory) {
      history = JSON.parse(storedHistory);
    }
  } catch (e) { console.warn(e); }
  if (!Array.isArray(history)) history = [];

  // Create a temporary canvas to render the current grid for the thumbnail
  var tempCanvas = document.createElement('canvas');
  var thumbSize = 120; // Max dimension for thumbnail
  var aspectRatio = state.gridWidth / state.gridHeight;
  var thumbW, thumbH;

  if (aspectRatio > 1) { // Landscape or square
    thumbW = thumbSize;
    thumbH = thumbSize / aspectRatio;
  } else { // Portrait
    thumbH = thumbSize;
    thumbW = thumbSize * aspectRatio;
  }

  tempCanvas.width = thumbW;
  tempCanvas.height = thumbH;
  var tempCtx = tempCanvas.getContext('2d');

  // Draw the current canvas content onto the temporary canvas
  // This assumes 'canvas' is the main drawing canvas
  tempCtx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, thumbW, thumbH);
  var thumbData = tempCanvas.toDataURL('image/png');
  var label = (customLabel || '').trim();
  if (!label) {
    if (source === 'generated' && state.patternInfo && state.patternInfo.name) {
      label = state.patternInfo.name;
    } else {
      label = makeSnapshotName(source);
    }
  }

  history.unshift({
    imgSrc: thumbData,
    width: state.gridWidth,
    height: state.gridHeight,
    data: state.gridData.map(function (row) { return row.slice(); }),
    name: state.patternInfo ? state.patternInfo.name : '',
    desc: state.patternInfo ? state.patternInfo.description : '',
    label: label,
    source: source === 'manual' ? 'manual' : 'generated',
    savedAt: new Date().toISOString()
  });

  // Keep last 5 locally
  if (history.length > 5) {
    history = history.slice(0, 5);
  }

  try {
    localStorage.setItem('rishaGridHistory', JSON.stringify(history));
  } catch (e) { console.warn(e); }

  renderPatternHistory();
}

function handleSaveDesign() {
  var defaultName = makeSnapshotName('manual');
  var input = window.prompt('Name this design (optional):', defaultName);
  if (input === null) return;
  var chosenName = input.trim() || defaultName;
  saveThumbnailToHistory('manual', chosenName);
}

function hasAnyStitches() {
  for (var y = 0; y < state.gridHeight; y++) {
    for (var x = 0; x < state.gridWidth; x++) {
      if (state.gridData[y] && state.gridData[y][x]) return true;
    }
  }
  return false;
}

function setPublishFeedback(message, variant, asHtml) {
  var feedback = document.getElementById('publish-feedback');
  if (!feedback) return;
  if (!message) {
    feedback.classList.add('hidden');
    feedback.classList.remove('publish-feedback--error', 'publish-feedback--success');
    feedback.textContent = '';
    return;
  }
  if (asHtml) {
    feedback.innerHTML = message;
  } else {
    feedback.textContent = message;
  }
  feedback.classList.remove('hidden');
  feedback.classList.toggle('publish-feedback--error', variant === 'error');
  feedback.classList.toggle('publish-feedback--success', variant === 'success');
}

function openPublishModal() {
  var modal = document.getElementById('publish-modal');
  var nameInput = document.getElementById('publish-name');
  var commentInput = document.getElementById('publish-comment');
  if (!modal) return;
  setPublishFeedback('', '', false);
  if (nameInput) {
    var storedName = '';
    try {
      storedName = localStorage.getItem(USERNAME_STORAGE_KEY) || '';
    } catch (e) { storedName = ''; }
    if (!nameInput.value.trim() && storedName) {
      nameInput.value = storedName;
    }
  }
  if (commentInput) {
    commentInput.value = '';
  }
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden', 'false');
  if (nameInput) nameInput.focus();
}

function closePublishModal() {
  var modal = document.getElementById('publish-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.setAttribute('aria-hidden', 'true');
  setPublishFeedback('', '', false);
}

function getAdminModeKey() {
  try {
    return (localStorage.getItem(ADMIN_KEY_STORAGE) || '').trim();
  } catch (e) {
    return '';
  }
}

function setFeedbackSubmitStatus(message, variant, asHtml) {
  var feedback = document.getElementById('feedback-submit-status');
  if (!feedback) return;
  if (!message) {
    feedback.classList.add('hidden');
    feedback.classList.remove('publish-feedback--error', 'publish-feedback--success');
    feedback.textContent = '';
    return;
  }
  if (asHtml) {
    feedback.innerHTML = message;
  } else {
    feedback.textContent = message;
  }
  feedback.classList.remove('hidden');
  feedback.classList.toggle('publish-feedback--error', variant === 'error');
  feedback.classList.toggle('publish-feedback--success', variant === 'success');
}

function formatFeedbackDate(isoValue) {
  if (!isoValue) return '';
  var normalized = String(isoValue).replace(' ', 'T');
  if (normalized.indexOf('Z') === -1 && normalized.indexOf('+') === -1) {
    normalized += 'Z';
  }
  var d = new Date(normalized);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function renderAdminFeedback(items) {
  var listEl = document.getElementById('feedback-admin-list');
  var statusEl = document.getElementById('feedback-admin-status');
  if (!listEl || !statusEl) return;

  listEl.innerHTML = '';
  if (!Array.isArray(items) || items.length === 0) {
    statusEl.textContent = 'No feedback yet.';
    return;
  }

  statusEl.textContent = items.length + ' feedback entr' + (items.length === 1 ? 'y' : 'ies');
  items.forEach(function (item) {
    var row = document.createElement('article');
    row.className = 'feedback-admin-item';

    var messageEl = document.createElement('div');
    messageEl.className = 'feedback-admin-item-message';
    messageEl.textContent = String(item.message || '');

    var metaEl = document.createElement('div');
    metaEl.className = 'feedback-admin-item-meta';
    var metaParts = [];
    if (item.page) metaParts.push('Page: ' + item.page);
    if (item.contact) metaParts.push('Contact: ' + item.contact);
    if (item.ip_hash) metaParts.push('IP hash: ' + item.ip_hash);
    if (item.created_at) metaParts.push(formatFeedbackDate(item.created_at));
    if (item.context) metaParts.push('Context: ' + item.context);
    metaEl.textContent = metaParts.join(' | ');

    row.appendChild(messageEl);
    row.appendChild(metaEl);
    listEl.appendChild(row);
  });
}

async function loadAdminFeedback() {
  var wrapEl = document.getElementById('feedback-admin-wrap');
  var statusEl = document.getElementById('feedback-admin-status');
  var listEl = document.getElementById('feedback-admin-list');
  var adminKey = getAdminModeKey();
  if (!wrapEl || !statusEl || !listEl || !adminKey) return;

  statusEl.textContent = 'Loading feedback...';
  listEl.innerHTML = '';

  try {
    var resp = await fetch('/api/admin/feedback?limit=50', {
      headers: { 'X-Admin-Key': adminKey }
    });
    var data = await resp.json().catch(function () { return {}; });
    if (!resp.ok) {
      throw new Error(data.detail || 'Failed to load feedback inbox.');
    }
    renderAdminFeedback(data.items || []);
  } catch (err) {
    statusEl.textContent = err.message || 'Failed to load feedback inbox.';
  }
}

function openFeedbackModal() {
  var modal = document.getElementById('feedback-modal');
  var messageInput = document.getElementById('feedback-message');
  var contactInput = document.getElementById('feedback-contact');
  var adminWrap = document.getElementById('feedback-admin-wrap');
  if (!modal) return;

  setFeedbackSubmitStatus('', '', false);
  if (messageInput) messageInput.value = '';
  if (contactInput) contactInput.value = '';
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden', 'false');
  if (messageInput) messageInput.focus();

  if (adminWrap) {
    if (getAdminModeKey()) {
      adminWrap.classList.remove('hidden');
      loadAdminFeedback();
    } else {
      adminWrap.classList.add('hidden');
    }
  }
}

function closeFeedbackModal() {
  var modal = document.getElementById('feedback-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.setAttribute('aria-hidden', 'true');
  setFeedbackSubmitStatus('', '', false);
}

async function handleFeedbackSubmit() {
  var submitBtn = document.getElementById('feedback-submit');
  var messageInput = document.getElementById('feedback-message');
  var contactInput = document.getElementById('feedback-contact');
  if (!submitBtn || !messageInput || !contactInput) return;

  var message = messageInput.value.trim();
  var contact = contactInput.value.trim();
  if (!message) {
    setFeedbackSubmitStatus('Please enter feedback before submitting.', 'error', false);
    return;
  }

  submitBtn.disabled = true;
  setFeedbackSubmitStatus('Sending feedback...', '', false);
  try {
    var payload = {
      message: message,
      contact: contact,
      page: 'studio',
      context: 'region=' + state.region + ',grid=' + state.gridWidth + 'x' + state.gridHeight
    };
    var resp = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    var data = await resp.json().catch(function () { return {}; });
    if (!resp.ok) {
      throw new Error(data.detail || 'Failed to send feedback.');
    }
    setFeedbackSubmitStatus('Thanks for the feedback!', 'success', false);
    if (getAdminModeKey()) {
      loadAdminFeedback();
    }
    setTimeout(function () {
      closeFeedbackModal();
    }, 850);
  } catch (err) {
    setFeedbackSubmitStatus(err.message || 'Failed to send feedback.', 'error', false);
  } finally {
    submitBtn.disabled = false;
  }
}

async function handlePublishSubmit() {
  var submitBtn = document.getElementById('publish-submit');
  var nameInput = document.getElementById('publish-name');
  var commentInput = document.getElementById('publish-comment');
  if (!submitBtn || !nameInput || !commentInput) return;

  if (!hasAnyStitches()) {
    setPublishFeedback('Draw or generate a design before publishing.', 'error', false);
    return;
  }

  var name = nameInput.value.trim().slice(0, 64);
  var comment = commentInput.value.trim().slice(0, 600);
  if (!name) name = 'Anonymous';

  var payload = {
    name: name,
    comment: comment,
    grid_data: state.gridData.map(function (row) { return row.slice(); }),
    grid_width: state.gridWidth,
    grid_height: state.gridHeight,
    region: state.region
  };

  submitBtn.disabled = true;
  setPublishFeedback('Publishing...', '', false);

  try {
    try {
      localStorage.setItem(USERNAME_STORAGE_KEY, name);
    } catch (e) { }

    var resp = await fetch('/api/gallery', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!resp.ok) {
      var err = await resp.json().catch(function () { return { detail: 'Failed to publish design.' }; });
      throw new Error(err.detail || 'Failed to publish design.');
    }

    saveThumbnailToHistory('manual', (state.patternInfo && state.patternInfo.name) || makeSnapshotName('manual'));
    setPublishFeedback('Published. <a href="/gallery">Open gallery</a>', 'success', true);

    setTimeout(function () {
      closePublishModal();
    }, 900);
  } catch (err) {
    setPublishFeedback(err.message || 'Failed to publish design.', 'error', false);
  } finally {
    submitBtn.disabled = false;
  }
}

function tryLoadPendingGalleryDesign() {
  var raw = null;
  try {
    raw = localStorage.getItem(PENDING_GALLERY_LOAD_KEY);
  } catch (e) { raw = null; }
  if (!raw) return false;

  try {
    localStorage.removeItem(PENDING_GALLERY_LOAD_KEY);
  } catch (e) { }

  var design = null;
  try {
    design = JSON.parse(raw);
  } catch (e) {
    return false;
  }

  if (!design || !Array.isArray(design.grid_data)) return false;
  var width = parseInt(design.grid_width, 10);
  var height = parseInt(design.grid_height, 10);
  if (!width || !height || width < 1 || height < 1) return false;
  if (design.grid_data.length !== height) return false;

  for (var y = 0; y < height; y++) {
    if (!Array.isArray(design.grid_data[y]) || design.grid_data[y].length !== width) {
      return false;
    }
  }

  state.gridWidth = width;
  state.gridHeight = height;
  state.gridData = design.grid_data.map(function (row) { return row.slice(); });

  if (design.region && REGIONS[design.region]) {
    state.region = design.region;
  }
  var regionSelect = document.getElementById('region-select');
  if (regionSelect) regionSelect.value = state.region;
  document.getElementById('grid-width').value = state.gridWidth;
  document.getElementById('width-val').value = state.gridWidth;
  document.getElementById('grid-height').value = state.gridHeight;
  document.getElementById('height-val').value = state.gridHeight;

  populateMotifs();
  updateRegionInfo();
  updateSwatches();

  var infoName = (design.name || '').trim();
  var infoDesc = (design.comment || '').trim() || 'Loaded from public gallery.';
  if (infoName) {
    state.patternInfo = { name: infoName, description: infoDesc };
    document.getElementById('info-name').textContent = state.patternInfo.name;
    document.getElementById('info-desc').textContent = state.patternInfo.description;
    document.getElementById('info-panel').classList.remove('hidden');
  } else {
    state.patternInfo = null;
    document.getElementById('info-panel').classList.add('hidden');
  }

  autoFitZoom();
  saveHistory();
  return true;
}

function loadPracticeDesign(path, name) {
  fetch('/api/practice/' + path)
    .then(function (r) {
      if (!r.ok) throw new Error('Failed to load');
      return r.json();
    })
    .then(function (design) {
      var w = design.gridWidth || design.grid_width;
      var h = design.gridHeight || design.grid_height;
      var data = design.gridData || design.grid_data;
      if (!w || !h || !Array.isArray(data)) return;

      state.gridWidth = w;
      state.gridHeight = h;
      state.gridData = data.map(function (row) { return row.slice(); });

      if (design.region && REGIONS[design.region]) {
        state.region = design.region;
        var regionSelect = document.getElementById('region-select');
        if (regionSelect) regionSelect.value = state.region;
        populateMotifs();
        updateRegionInfo();
        updateSwatches();
      }

      state.patternInfo = { name: name, description: 'Practice design — ' + name };
      document.getElementById('info-name').textContent = state.patternInfo.name;
      document.getElementById('info-desc').textContent = state.patternInfo.description;
      document.getElementById('info-panel').classList.remove('hidden');

      document.getElementById('grid-width').value = w;
      document.getElementById('width-val').value = w;
      document.getElementById('grid-height').value = h;
      document.getElementById('height-val').value = h;

      autoFitZoom();
      saveHistory();
      renderCanvas();
    })
    .catch(function () {
      alert('Could not load practice design.');
    });
}

function initPracticeDesigns() {
  var container = document.getElementById('practice-designs');
  if (!container) return;

  fetch('/api/practice')
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (!data.items || !data.items.length) {
        container.innerHTML = '<p class="practice-empty">No practice designs available.</p>';
        return;
      }

      var difficulties = {};
      data.items.forEach(function (item) {
        if (!difficulties[item.difficulty]) difficulties[item.difficulty] = [];
        difficulties[item.difficulty].push(item);
      });

      var order = ['easy', 'medium', 'hard'];
      var html = '';
      order.forEach(function (diff) {
        var items = difficulties[diff];
        if (!items) return;
        html += '<div class="practice-group">';
        html += '<span class="practice-difficulty practice-difficulty--' + diff + '">' + diff + '</span>';
        html += '<div class="practice-list">';
        items.forEach(function (item) {
          html += '<button class="practice-btn" data-path="' + item.path + '" data-name="' + item.name + '">';
          html += item.name;
          html += '</button>';
        });
        html += '</div></div>';
      });

      container.innerHTML = html;

      container.addEventListener('click', function (e) {
        var btn = e.target.closest('.practice-btn');
        if (!btn) return;
        loadPracticeDesign(btn.dataset.path, btn.dataset.name);
      });
    })
    .catch(function () {
      container.innerHTML = '<p class="practice-empty">Could not load practice designs.</p>';
    });
}

function handleClear() {
  if (!confirm('Clear the canvas? This cannot be undone.')) return;
  state.gridData = initGrid(state.gridWidth, state.gridHeight);
  state.patternInfo = null;
  document.getElementById('info-panel').classList.add('hidden');
  saveHistory();
  renderCanvas();
}

function getColorCounts() {
  var counts = {};
  for (var y = 0; y < state.gridHeight; y++) {
    for (var x = 0; x < state.gridWidth; x++) {
      var color = state.gridData[y] && state.gridData[y][x];
      if (!color) continue;
      var normalized = normalizeHexColor(color);
      if (!isValidHexColor(normalized)) continue;
      counts[normalized] = (counts[normalized] || 0) + 1;
    }
  }
  return counts;
}

function getLegendColors(colorCounts) {
  return Object.keys(colorCounts).sort(function (a, b) {
    if (colorCounts[b] !== colorCounts[a]) return colorCounts[b] - colorCounts[a];
    return a.localeCompare(b);
  });
}

function formatLegendLabel(color, count) {
  var dmc = getDmcEntryForHex(color);
  if (dmc) {
    return 'DMC ' + dmc.code + ' ' + dmc.name + ' · ' + count;
  }
  return color + ' · ' + count;
}

function escapeSvgText(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getDmcLegendEntries(colorCounts) {
  return getLegendColors(colorCounts).map(function (color) {
    var dmc = getDmcEntryForHex(color);
    return {
      color: color,
      count: colorCounts[color],
      dmcCode: dmc ? dmc.code : '',
      dmcName: dmc ? dmc.name : '',
    };
  });
}

function handleExportJSON() {
  var colorCounts = getColorCounts();
  var blob = new Blob([JSON.stringify({
    gridWidth: state.gridWidth, gridHeight: state.gridHeight,
    gridData: state.gridData, region: state.region, patternInfo: state.patternInfo,
    dmcLegend: getDmcLegendEntries(colorCounts),
  }, null, 2)], { type: 'application/json' });
  downloadBlob(blob, stampedName('json'));
}

function handleExportPNG() {
  var link = document.createElement('a');
  link.download = stampedName('png');
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function handleExportSVG() {
  var w = state.gridWidth, h = state.gridHeight;
  var cs = 10;
  var vm = state.viewMode;

  var colorCounts = getColorCounts();
  var colors = getLegendColors(colorCounts);
  var itemW = 110;
  var itemsPerRow = Math.max(1, Math.floor((w * cs) / itemW));
  var legendRows = Math.ceil((colors.length + 1) / itemsPerRow);
  var legendH = legendRows * 20 + 28;

  var svgW = w * cs;
  var svgH = h * cs + legendH;
  var region = currentRegion();
  var sw = Math.max(0.8, cs / 6);
  var pad = cs * 0.15;

  var out = [];
  out.push('<?xml version="1.0" encoding="UTF-8"?>');
  out.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + svgW + '" height="' + svgH + '" viewBox="0 0 ' + svgW + ' ' + svgH + '">');
  out.push('<title>risha \u2014 ' + region.name + ' tatreez</title>');
  out.push('<rect width="' + svgW + '" height="' + (h * cs) + '" fill="#FAFAF8"/>');

  for (var sy = 0; sy < h; sy++) {
    for (var sx = 0; sx < w; sx++) {
      var sc = state.gridData[sy] && state.gridData[sy][sx];
      if (!sc) continue;
      var ox = sx * cs, oy = sy * cs;
      if (vm === 'block') {
        out.push('<rect x="' + ox + '" y="' + oy + '" width="' + cs + '" height="' + cs + '" fill="' + sc + '"/>');
      } else {
        out.push('<line x1="' + (ox + pad).toFixed(1) + '" y1="' + (oy + pad).toFixed(1) + '" x2="' + (ox + cs - pad).toFixed(1) + '" y2="' + (oy + cs - pad).toFixed(1) + '" stroke="' + sc + '" stroke-width="' + sw + '" stroke-linecap="round"/>');
        out.push('<line x1="' + (ox + cs - pad).toFixed(1) + '" y1="' + (oy + pad).toFixed(1) + '" x2="' + (ox + pad).toFixed(1) + '" y2="' + (oy + cs - pad).toFixed(1) + '" stroke="' + sc + '" stroke-width="' + sw + '" stroke-linecap="round"/>');
      }
    }
  }

  out.push('<g fill="none">');
  for (var gy = 0; gy <= h; gy++) {
    var gys = (gy * cs).toString();
    if (gy % 10 === 0) {
      out.push('<line x1="0" y1="' + gys + '" x2="' + svgW + '" y2="' + gys + '" stroke="#B8B4AE" stroke-width="0.7"/>');
    } else {
      out.push('<line x1="0" y1="' + gys + '" x2="' + svgW + '" y2="' + gys + '" stroke="#E0DDD8" stroke-width="0.3"/>');
    }
  }
  for (var gx = 0; gx <= w; gx++) {
    var gxs = (gx * cs).toString();
    if (gx % 10 === 0) {
      out.push('<line x1="' + gxs + '" y1="0" x2="' + gxs + '" y2="' + (h * cs) + '" stroke="#B8B4AE" stroke-width="0.7"/>');
    } else {
      out.push('<line x1="' + gxs + '" y1="0" x2="' + gxs + '" y2="' + (h * cs) + '" stroke="#E0DDD8" stroke-width="0.3"/>');
    }
  }
  out.push('</g>');

  out.push('<rect y="' + (h * cs) + '" width="' + svgW + '" height="' + legendH + '" fill="#EEE8DF"/>');
  out.push('<line x1="0" y1="' + (h * cs) + '" x2="' + svgW + '" y2="' + (h * cs) + '" stroke="#C8BAA8" stroke-width="0.8"/>');

  var lx = 10, ly = h * cs + 16;
  colors.forEach(function (color) {
    out.push('<rect x="' + lx + '" y="' + (ly - 9) + '" width="12" height="12" fill="' + color + '" rx="2"/>');
    out.push('<text x="' + (lx + 16) + '" y="' + ly + '" font-family="monospace" font-size="9.5" fill="#5A4A3A">' + escapeSvgText(formatLegendLabel(color, colorCounts[color])) + '</text>');
    lx += itemW;
    if (lx > svgW - itemW) { lx = 10; ly += 20; }
  });

  out.push('<text x="' + (svgW / 2) + '" y="' + (svgH - 7) + '" font-family="serif" font-size="9" fill="#9B8672" text-anchor="middle">' + region.name + ' \u2014 ' + region.arabic + ' \u00b7 risha \u00b7 ' + w + '\u00d7' + h + '</text>');
  out.push('</svg>');

  var blob = new Blob([out.join('\n')], { type: 'image/svg+xml' });
  downloadBlob(blob, stampedName('svg'));
}

function handleExportPDF() {
  if (!window.jspdf) {
    alert('PDF library is still loading — please try again in a moment.');
    return;
  }
  var w = state.gridWidth, h = state.gridHeight;
  var cs = Math.min(8, Math.max(2, Math.floor(800 / Math.max(w, h))));
  var dpr = 2;
  var oc = document.createElement('canvas');
  oc.width = w * cs * dpr;
  oc.height = h * cs * dpr;
  var octx = oc.getContext('2d');
  octx.scale(dpr, dpr);

  octx.fillStyle = '#FAFAF8';
  octx.fillRect(0, 0, w * cs, h * cs);

  for (var pgy = 0; pgy <= h; pgy++) {
    octx.strokeStyle = pgy % 10 === 0 ? '#B8B4AE' : '#E8E7E4';
    octx.lineWidth = pgy % 10 === 0 ? 0.8 : 0.35;
    octx.beginPath(); octx.moveTo(0, pgy * cs); octx.lineTo(w * cs, pgy * cs); octx.stroke();
  }
  for (var pgx = 0; pgx <= w; pgx++) {
    octx.strokeStyle = pgx % 10 === 0 ? '#B8B4AE' : '#E8E7E4';
    octx.lineWidth = pgx % 10 === 0 ? 0.8 : 0.35;
    octx.beginPath(); octx.moveTo(pgx * cs, 0); octx.lineTo(pgx * cs, h * cs); octx.stroke();
  }

  var vm = state.viewMode;
  for (var psy = 0; psy < h; psy++) {
    for (var psx = 0; psx < w; psx++) {
      var psc = state.gridData[psy] && state.gridData[psy][psx];
      if (!psc) continue;
      if (vm === 'block') {
        octx.fillStyle = psc;
        octx.fillRect(psx * cs, psy * cs, cs, cs);
      } else {
        octx.strokeStyle = psc;
        octx.lineWidth = Math.max(0.8, cs / 5);
        octx.lineCap = 'round';
        var pp = cs * 0.18;
        octx.beginPath(); octx.moveTo(psx * cs + pp, psy * cs + pp); octx.lineTo((psx + 1) * cs - pp, (psy + 1) * cs - pp); octx.stroke();
        octx.beginPath(); octx.moveTo((psx + 1) * cs - pp, psy * cs + pp); octx.lineTo(psx * cs + pp, (psy + 1) * cs - pp); octx.stroke();
      }
    }
  }

  var imgData = oc.toDataURL('image/png');
  var jsPDF = window.jspdf.jsPDF;
  var orientation = (w / h > 1.3) ? 'landscape' : 'portrait';
  var doc = new jsPDF({ orientation: orientation, unit: 'mm', format: 'a4' });

  var pageW = doc.internal.pageSize.getWidth();
  var pageH = doc.internal.pageSize.getHeight();
  var margin = 14;
  var headerH = 14;
  var footerH = 10;
  var legendH = 28;
  var usableW = pageW - margin * 2;
  var usableH = pageH - margin - headerH - legendH - footerH;

  var aspect = w / h;
  var fitW, fitH;
  if (aspect > usableW / usableH) {
    fitW = usableW; fitH = fitW / aspect;
  } else {
    fitH = usableH; fitW = fitH * aspect;
  }
  var imgX = margin + (usableW - fitW) / 2;
  var imgY = margin + headerH;

  var region = currentRegion();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(26, 18, 10);
  doc.text('risha - ' + region.name, margin, margin + 8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(106, 84, 64);
  doc.text(w + '\u00d7' + h + ' grid', pageW - margin, margin + 8, { align: 'right' });

  doc.addImage(imgData, 'PNG', imgX, imgY, fitW, fitH);
  doc.setDrawColor(200, 186, 168);
  doc.setLineWidth(0.3);
  doc.rect(imgX, imgY, fitW, fitH);

  var colorCounts = getColorCounts();
  var legendColors = getLegendColors(colorCounts);

  var lgy = imgY + fitH + 7;
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(90, 74, 58);
  doc.text('Color legend', margin, lgy);
  lgy += 5;

  var lcx = margin, colW = 52;
  var maxCols = Math.max(1, Math.floor(usableW / colW));
  var colIdx = 0;
  legendColors.forEach(function (color) {
    var rgb = hexToRgb(color);
    doc.setFillColor(rgb[0], rgb[1], rgb[2]);
    doc.roundedRect(lcx, lgy - 2.8, 5, 5, 1, 1, 'F');
    doc.setDrawColor(180, 170, 160);
    doc.setLineWidth(0.2);
    doc.roundedRect(lcx, lgy - 2.8, 5, 5, 1, 1, 'S');
    doc.setFont('courier', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(60, 50, 40);
    doc.text(formatLegendLabel(color, colorCounts[color].toLocaleString()), lcx + 6.5, lgy + 1.2);
    colIdx++;
    if (colIdx >= maxCols) { colIdx = 0; lcx = margin; lgy += 7; }
    else { lcx += colW; }
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(155, 134, 114);
  doc.text('Generated by risha \u00b7 Palestinian embroidery studio', margin, pageH - 5);
  doc.text(new Date().toLocaleDateString(), pageW - margin, pageH - 5, { align: 'right' });

  doc.save(stampedName('pdf'));
}

function handleDownload() {
  var formatEl = document.getElementById('download-format');
  var format = formatEl ? formatEl.value : 'png';
  if (format === 'json') return handleExportJSON();
  if (format === 'svg') return handleExportSVG();
  if (format === 'pdf') return handleExportPDF();
  return handleExportPNG();
}

function stampedName(ext) {
  var d = new Date();
  var ts = d.getFullYear()
    + String(d.getMonth() + 1).padStart(2, '0')
    + String(d.getDate()).padStart(2, '0')
    + '-' + String(d.getHours()).padStart(2, '0')
    + String(d.getMinutes()).padStart(2, '0')
    + String(d.getSeconds()).padStart(2, '0');
  return 'risha-' + ts + '.' + ext;
}

function downloadBlob(blob, filename) {
  var url = URL.createObjectURL(blob);
  var link = document.createElement('a');
  link.href = url; link.download = filename; link.click();
  URL.revokeObjectURL(url);
}

function setZoom(newZoom) {
  state.zoom = Math.max(2, Math.min(40, newZoom));
  document.getElementById('zoom-display').textContent = state.zoom;
  clampPan();
  renderCanvas();
}

function clampPan() {
  if (!canvas) return;
  var viewport = document.querySelector('.canvas-area');
  if (!viewport) return;

  var gridVisW = state.gridWidth * state.zoom;
  var gridVisH = state.gridHeight * state.zoom;
  var wrapW = viewport.clientWidth;
  var wrapH = viewport.clientHeight;

  // Since .canvas-wrap has justify-content:center and align-items:center
  // The max distance we can pan in either direction before the edge of the
  // canvas enters the viewport is half the overflow size plus some margin padding.

  var maxPanX = Math.max(0, (gridVisW - wrapW) / 2) + 20;
  var maxPanY = Math.max(0, (gridVisH - wrapH) / 2) + 20;

  state.panX = Math.max(-maxPanX, Math.min(state.panX, maxPanX));
  state.panY = Math.max(-maxPanY, Math.min(state.panY, maxPanY));
}

document.addEventListener('DOMContentLoaded', function () {
  canvas = document.getElementById('grid-canvas');
  ctx = canvas.getContext('2d', { alpha: false });
  loadRecentColors();

  state.gridWidth = parseInt(document.getElementById('grid-width').value, 10) || 30;
  state.gridHeight = parseInt(document.getElementById('grid-height').value, 10) || 30;
  state.gridData = initGrid(state.gridWidth, state.gridHeight);
  autoFitZoom();
  renderCanvas();
  updateSwatches();
  renderRecentColors();
  populateMotifs();
  updateRegionInfo();
  loadDmcPalette().then(function () {
    var palette = getRegionPaletteColors();
    if (palette.length && palette.indexOf(state.currentColor) === -1) {
      setCurrentColor(palette[0], false);
    } else {
      updateSwatches();
      updateRegionInfo();
      renderCanvas();
    }
  });
  var loadedPendingDesign = tryLoadPendingGalleryDesign();
  renderPatternHistory();
  initPracticeDesigns();
  if (!loadedPendingDesign) {
    saveHistory(); // Initialize first history state
  }
  updateHistoryButtons();
  var mobileLayoutQuery = window.matchMedia('(max-width: 800px)');
  var lastViewportOrientation = window.innerWidth > window.innerHeight ? 'landscape' : 'portrait';

  // Let the first layout settle before fitting the canvas.
  setTimeout(function () {
    autoFitZoom();
  }, 60);

  function handleViewportResize() {
    var nextOrientation = window.innerWidth > window.innerHeight ? 'landscape' : 'portrait';
    if (mobileLayoutQuery.matches && nextOrientation !== lastViewportOrientation) {
      lastViewportOrientation = nextOrientation;
      autoFitZoom();
      return;
    }

    lastViewportOrientation = nextOrientation;
    clampPan();
    renderCanvas();
  }

  var resizeTick = null;
  window.addEventListener('resize', function () {
    if (resizeTick) cancelAnimationFrame(resizeTick);
    resizeTick = requestAnimationFrame(handleViewportResize);
  });

  window.addEventListener('orientationchange', function () {
    if (!mobileLayoutQuery.matches) return;
    setTimeout(function () {
      autoFitZoom();
    }, 120);
  });

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  // Info panel close
  document.getElementById('info-close').addEventListener('click', function () {
    document.getElementById('info-panel').classList.add('hidden');
  });

  // Mode switcher
  var modeTabs = document.querySelectorAll('.mode-tab');
  modeTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      modeTabs.forEach(function (t) { t.classList.remove('mode-tab--on'); });
      tab.classList.add('mode-tab--on');
      var mode = tab.dataset.mode;
      document.getElementById('panel-create').classList.toggle('hidden', mode !== 'create');
      document.getElementById('panel-practice').classList.toggle('hidden', mode !== 'practice');
    });
  });

  // Region change -> update swatches + motifs
  document.getElementById('region-select').addEventListener('change', function (e) {
    state.region = e.target.value;
    var nextPalette = getRegionPaletteColors();
    setCurrentColor((nextPalette[0] || currentRegion().colors[0]), false);

    populateMotifs();
    updateRegionInfo();
  });

  // Sliders
  var widthSlider = document.getElementById('grid-width');
  var heightSlider = document.getElementById('grid-height');
  var widthInput = document.getElementById('width-val');
  var heightInput = document.getElementById('height-val');

  function validateDimensionInput(input, slider) {
    var val = parseInt(input.value, 10);
    if (isNaN(val) || val < 10 || val > 200) {
      input.classList.add('error');
      return null;
    }
    input.classList.remove('error');
    slider.value = val;
    return val;
  }

  widthSlider.addEventListener('input', function (e) {
    widthInput.value = e.target.value;
    widthInput.classList.remove('error');
  });
  widthSlider.addEventListener('change', function (e) {
    var val = parseInt(e.target.value, 10);
    widthInput.value = val;
    widthInput.classList.remove('error');
    resizeGrid(val, state.gridHeight);
  });

  widthInput.addEventListener('input', function () {
    validateDimensionInput(widthInput, widthSlider);
  });
  widthInput.addEventListener('change', function () {
    var val = validateDimensionInput(widthInput, widthSlider);
    if (val !== null) {
      resizeGrid(val, state.gridHeight);
    }
  });

  heightSlider.addEventListener('input', function (e) {
    heightInput.value = e.target.value;
    heightInput.classList.remove('error');
  });
  document.getElementById('grid-height').addEventListener('change', function (e) {
    var val = parseInt(e.target.value, 10);
    heightInput.value = val;
    heightInput.classList.remove('error');
    resizeGrid(state.gridWidth, val);
  });

  heightInput.addEventListener('input', function () {
    validateDimensionInput(heightInput, heightSlider);
  });
  heightInput.addEventListener('change', function () {
    var val = validateDimensionInput(heightInput, heightSlider);
    if (val !== null) {
      resizeGrid(state.gridWidth, val);
    }
  });

  // Generate
  document.getElementById('generate-btn').addEventListener('click', handleGenerate);

  // Image upload with preview
  document.getElementById('reference-image').addEventListener('change', function (e) {
    if (e.target.files && e.target.files[0]) {
      handleImageFile(e.target.files[0]);
    } else {
      clearImagePreview();
    }
  });

  // Tiling Preview Toggle
  var tilePreview = document.getElementById('tiling-preview');
  var tileToggle = document.getElementById('toggle-tiling');
  if (tileToggle && tilePreview) {
    tileToggle.addEventListener('click', function () {
      tilePreview.classList.toggle('hidden');
      tileToggle.classList.toggle('icon-btn--on');
    });
  }

  // Camera capture
  document.getElementById('reference-camera').addEventListener('change', function (e) {
    if (e.target.files && e.target.files[0]) {
      handleImageFile(e.target.files[0]);
    }
  });

  // Image clear button
  document.getElementById('img-clear').addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
    clearImagePreview();
  });
  // Click to open file picker
  var dropArea = document.getElementById('drop-area');
  dropArea.addEventListener('click', function (e) {
    if (e.target.closest('#img-clear')) return;
    document.getElementById('reference-image').click();
  });
  ['dragenter', 'dragover'].forEach(function (evt) {
    dropArea.addEventListener(evt, function (e) { e.preventDefault(); dropArea.classList.add('drag-over'); });
  });
  ['dragleave', 'drop'].forEach(function (evt) {
    dropArea.addEventListener(evt, function () { dropArea.classList.remove('drag-over'); });
  });
  dropArea.addEventListener('drop', function (e) {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length) {
      handleImageFile(e.dataTransfer.files[0]);
    }
  });

  // View mode
  var btnCross = document.getElementById('btn-cross');
  var btnBlock = document.getElementById('btn-block');
  btnCross.addEventListener('click', function () {
    state.viewMode = 'cross';
    btnCross.classList.add('icon-btn--on'); btnBlock.classList.remove('icon-btn--on');
    renderCanvas();
  });
  btnBlock.addEventListener('click', function () {
    state.viewMode = 'block';
    btnBlock.classList.add('icon-btn--on'); btnCross.classList.remove('icon-btn--on');
    renderCanvas();
  });

  // Symmetry
  var symIds = ['sym-none', 'sym-h', 'sym-v', 'sym-4'];
  var symVals = { 'sym-none': 'none', 'sym-h': 'mirror-h', 'sym-v': 'mirror-v', 'sym-4': 'mirror-4' };
  symIds.forEach(function (id) {
    document.getElementById(id).addEventListener('click', function () {
      state.symmetry = symVals[id];
      symIds.forEach(function (bid) {
        document.getElementById(bid).classList.toggle('icon-btn--on', bid === id);
      });
      renderCanvas();
    });
  });

  // Custom color
  document.getElementById('custom-color').addEventListener('input', function (e) {
    // Live preview while dragging in the color picker
    setCurrentColor(e.target.value, false);
  });
  document.getElementById('custom-color').addEventListener('change', function (e) {
    // Commit only the final picked color to recent history
    setCurrentColor(e.target.value, true);
  });

  // Tab groups
  setupTabGroup('repeat-tabs');
  setupTabGroup('flow-tabs');
  setupTabGroup('density-tabs');

  // Zoom
  document.getElementById('zoom-out').addEventListener('click', function () { setZoom(state.zoom - 2); });
  document.getElementById('zoom-in').addEventListener('click', function () { setZoom(state.zoom + 2); });

  // Canvas Scroll Zooming
  canvas.parentElement.addEventListener('wheel', function (e) {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      var dir = e.deltaY < 0 ? 2 : -2;
      setZoom(state.zoom + dir);
    } else {
      // Scroll to pan
      e.preventDefault();
      state.panX -= e.deltaX;
      state.panY -= e.deltaY;
      clampPan();
      renderCanvas();
    }
  }, { passive: false });

  // Keyboard Spacebar for panning
  window.addEventListener('keydown', function (e) {
    var publishModal = document.getElementById('publish-modal');
    var publishOpen = publishModal && !publishModal.classList.contains('hidden');
    var feedbackModal = document.getElementById('feedback-modal');
    var feedbackOpen = feedbackModal && !feedbackModal.classList.contains('hidden');
    if (feedbackOpen && e.key === 'Escape') {
      e.preventDefault();
      closeFeedbackModal();
      return;
    }
    if (feedbackOpen && e.key === 'Enter' && e.target.id !== 'feedback-message') {
      e.preventDefault();
      handleFeedbackSubmit();
      return;
    }
    if (publishOpen && e.key === 'Escape') {
      e.preventDefault();
      closePublishModal();
      return;
    }
    if (publishOpen && e.key === 'Enter' && e.target.id !== 'publish-comment') {
      e.preventDefault();
      handlePublishSubmit();
      return;
    }

    var isUndo = (e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'Z');
    var isRedo = ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'z' || e.key === 'Z')) ||
      ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y'));
    if (isUndo) {
      e.preventDefault();
      undo();
      return;
    }
    if (isRedo) {
      e.preventDefault();
      redo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleGenerate();
      return;
    }
    if (e.code === 'Space' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
      e.preventDefault();
      state.spaceDown = true;
      canvas.style.cursor = 'grab';
      return;
    }
  });
  window.addEventListener('keyup', function (e) {
    if (e.code === 'Space') {
      state.spaceDown = false;
      canvas.style.cursor = 'crosshair';
    }
  });

  // Clear
  document.getElementById('undo-btn').addEventListener('click', undo);
  document.getElementById('redo-btn').addEventListener('click', redo);
  document.getElementById('clear-btn').addEventListener('click', handleClear);

  // Export
  document.getElementById('save-design').addEventListener('click', handleSaveDesign);
  document.getElementById('publish-btn').addEventListener('click', openPublishModal);
  document.getElementById('feedback-btn').addEventListener('click', openFeedbackModal);
  document.getElementById('publish-cancel').addEventListener('click', closePublishModal);
  document.getElementById('publish-submit').addEventListener('click', handlePublishSubmit);
  document.getElementById('feedback-cancel').addEventListener('click', closeFeedbackModal);
  document.getElementById('feedback-submit').addEventListener('click', handleFeedbackSubmit);
  document.getElementById('feedback-admin-refresh').addEventListener('click', function () {
    loadAdminFeedback();
  });
  document.getElementById('publish-modal').addEventListener('click', function (e) {
    if (e.target && e.target.id === 'publish-modal') {
      closePublishModal();
    }
  });
  document.getElementById('feedback-modal').addEventListener('click', function (e) {
    if (e.target && e.target.id === 'feedback-modal') {
      closeFeedbackModal();
    }
  });
  document.getElementById('download-btn').addEventListener('click', handleDownload);

  // Info panel dismiss
  var infoClose = document.getElementById('info-close');
  if (infoClose) {
    infoClose.addEventListener('click', function () {
      document.getElementById('info-panel').classList.add('hidden');
      state.patternInfo = null;
    });
  }

  // Create / Practice mode switcher
  document.querySelectorAll('.mode-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var mode = btn.dataset.mode;
      document.querySelectorAll('.mode-tab').forEach(function (b) {
        b.classList.toggle('mode-tab--on', b === btn);
      });
      var createPanel = document.getElementById('panel-create');
      var practicePanel = document.getElementById('panel-practice');
      if (createPanel) createPanel.classList.toggle('hidden', mode !== 'create');
      if (practicePanel) practicePanel.classList.toggle('hidden', mode !== 'practice');
      if (mode === 'practice') loadPracticeDesigns();
    });
  });

  var galleryLipToggle = document.getElementById('gallery-lip-toggle');
  var galleryLipPanel = document.getElementById('gallery-lip-panel');
  if (galleryLipToggle && galleryLipPanel) {
    galleryLipToggle.addEventListener('click', function (e) {
      e.stopPropagation();
      var isOpen = galleryLipPanel.classList.toggle('gallery-lip-panel--open');
      galleryLipToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      galleryLipPanel.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
    });
    galleryLipPanel.addEventListener('click', function (e) {
      e.stopPropagation();
    });
    document.addEventListener('click', function () {
      if (!galleryLipPanel.classList.contains('gallery-lip-panel--open')) return;
      galleryLipPanel.classList.remove('gallery-lip-panel--open');
      galleryLipToggle.setAttribute('aria-expanded', 'false');
      galleryLipPanel.setAttribute('aria-hidden', 'true');
    });
  }
});
