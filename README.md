# Risha (Tatreez AI)

Risha is an interactive studio for creating Palestinian tatreez-inspired patterns with AI, then refining them on a stitch grid.

## What You Can Do

- Generate motifs from a prompt, motif keywords, and regional style.
- Tune pattern structure with repeat, flow, density, and color palette controls.
- Edit every stitch on a live grid canvas.
- Save and publish finished designs to the gallery.

## Why It Feels Different

- Regional references are grounded in Palestinian tatreez traditions.
- AI output is transformed into an editable stitch grid, not just a flat image.
- Color matching is quantized to palette-friendly thread-like values for cleaner results.

## How It Works

1. You choose region, motif, and styling controls.
2. AI generates a high-contrast motif image.
3. The image is sampled and converted into a structured grid.
4. You refine, save, and optionally publish your design.

## Built With

- FastAPI + Jinja2
- Vanilla JavaScript + HTML5 canvas
- Gemini (`google-genai`) (gemini-3.1-pro-preview and gemini-3-pro-image-preview)
- SQLite gallery storage

## For Contributors

Prerequisite: Python 3.11+

```bash
uv sync
uv run uvicorn main:app --reload
```

Create `.env` from `.env.example` and set `GEMINI_API_KEY`.
