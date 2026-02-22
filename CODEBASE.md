# Risha Codebase Breakdown

Risha is a web app for generating and editing Palestinian tatreez embroidery patterns using AI.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | FastAPI (Python 3.11+) |
| Frontend | Vanilla JavaScript, HTML5 Canvas |
| Templating | Jinja2 |
| Database | SQLite3 |
| AI | Google Gemini (`gemini-3-pro-image-preview`) |
| Deployment | Railway |

---

## Directory Structure

```
risha/
├── main.py                     # FastAPI app entry point
├── pyproject.toml              # Dependencies & project config
├── .env.example                # Environment variables template
├── Procfile                    # Railway deployment
├── railway.json                # Railway config
│
├── services/
│   └── gemini.py               # Gemini AI integration
│
├── templates/
│   ├── index.html              # Main studio page
│   ├── gallery.html            # Public gallery
│   └── about.html              # About page
│
├── static/
│   ├── canvas.js               # Core canvas/grid logic
│   ├── gallery.js              # Gallery page logic
│   ├── styles.css              # All application styles
│   └── favicon.svg
│
└── scripts/                    # Utility scripts
    ├── test_gen.py
    ├── list_models.py
    ├── generate_previews.py
    └── admin_cleanup_gallery.py
```

---

## Key Files & What They Do

### Backend

#### `main.py` — FastAPI Application
The main entry point. Handles:
- Route definitions (pages + API)
- Database initialization
- Security middleware (payload limits, headers)
- Gallery CRUD operations

**API Endpoints:**
| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/` | Studio page |
| `GET` | `/gallery` | Gallery page |
| `GET` | `/about` | About page |
| `POST` | `/api/generate` | Generate pattern via Gemini |
| `POST` | `/api/gallery` | Publish design |
| `GET` | `/api/gallery` | Fetch published designs |
| `DELETE` | `/api/gallery/{id}` | Admin delete |

#### `services/gemini.py` — AI Generation Service
Handles all Gemini AI interactions:
- Pattern generation with regional tatreez knowledge
- System prompt with Palestinian embroidery context
- Color palette integration
- Retry logic for API calls

---

### Frontend

#### `static/canvas.js` — Core Application Logic (~1800 lines)
The heart of the studio. Major sections:

| Section | What It Does |
|---------|--------------|
| **State Management** | Global `state` object with grid data, zoom, colors, history |
| **Grid System** | 2D array representing stitch colors |
| **Canvas Rendering** | HTML5 Canvas with cross-stitch or block view modes |
| **Drawing Tools** | Pointer-based drawing with symmetry modes |
| **Color System** | Regional palettes, custom picker, recent colors |
| **Image Processing** | Converts AI images to grid via color quantization |
| **Export** | PNG, SVG, PDF, JSON export functions |
| **History** | Undo/redo with localStorage persistence |

**State Object Structure:**
```javascript
state = {
  gridData: [],           // 2D array of hex colors
  gridWidth: 30,
  gridHeight: 30,
  zoom: 15,
  viewMode: 'cross',      // 'cross' or 'block'
  currentColor: '#8B0000',
  region: 'ramallah',
  symmetry: 'none',       // 'none', 'mirror-h', 'mirror-v', 'mirror-4'
  historyStack: [],       // Undo/redo
  historyIndex: -1,
  panX: 0, panY: 0,       // Canvas panning
  recentColors: [],
  patternInfo: null       // AI-generated pattern metadata
}
```

#### `static/gallery.js` — Gallery Page (~280 lines)
- Fetches designs from `/api/gallery`
- Renders gallery grid with canvas previews
- Admin delete functionality
- "Open in Studio" via localStorage handoff

#### `static/styles.css` — Application Styles (~1750 lines)
Single CSS file with:
- CSS custom properties for theming
- Regional color tinting system
- Responsive design (mobile breakpoint at 800px)
- Component styles (sidebar, toolbar, canvas, gallery, modals)
- Grain texture overlay and visual effects

---

### Templates

| File | Purpose |
|------|---------|
| `index.html` | Main studio UI with sidebar controls and canvas |
| `gallery.html` | Public gallery grid view |
| `about.html` | Information about tatreez and the project |

---

## Data Flow

### Pattern Generation
```
User input → POST /api/generate → Gemini AI → Base64 image
                                              ↓
                              canvas.js converts to grid
                                              ↓
                              Stored in memory (state.gridData)
```

### Publishing to Gallery
```
state.gridData → POST /api/gallery → SQLite (gallery.db)
```

### Loading from Gallery
```
GET /api/gallery → JSON response → gallery.js renders previews
                                              ↓
                              "Open in Studio" → localStorage → canvas.js loads
```

---

## Database Schema

SQLite database (`gallery.db`) with single table:

```sql
CREATE TABLE designs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    comment TEXT DEFAULT '',
    grid_data TEXT NOT NULL,        -- JSON: 2D array of hex colors
    grid_width INTEGER NOT NULL,
    grid_height INTEGER NOT NULL,
    region TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
)
```

---

## Regional System

10 Palestinian regions with distinct styles:
- Ramallah, Bethlehem, Al-Khalil (Hebron), Jaffa, Jerusalem
- Gaza, Nablus, Jenin, Galilee, Negev

Each region defines:
- Color palettes
- Traditional motifs
- Arabic names
- Style descriptions

Region data is embedded in both `canvas.js` (frontend) and `gemini.py` (AI prompts).

---

## localStorage Keys

| Key | Purpose |
|-----|---------|
| `rishaRecentColors` | Recent color palette |
| `rishaGridHistory` | Pattern history (last 5) |
| `rishaUsername` | Saved username for publishing |
| `rishaGalleryAdminKey` | Admin authentication |
| `rishaPendingLoad` | Gallery → Studio handoff |

---

## Security Features

- Payload size limits (12MB generate, 2MB gallery)
- Security headers (X-Content-Type-Options, X-Frame-Options, etc.)
- Parameterized SQL queries
- XSS input sanitization
- Admin key authentication for moderation
- Rate limiting via semaphore (max 5 concurrent generations)

---

## Environment Variables

| Variable | Purpose |
|----------|---------|
| `GEMINI_API_KEY` | Required for AI generation |
| `APP_URL` | Application URL (auto-set on Railway) |
