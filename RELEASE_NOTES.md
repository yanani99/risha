# Release Notes — yazan/improvements

## Bug Fixes

### Grid dimensions mismatch on startup
The app launched displaying a square grid regardless of the width/height slider values. The root cause was a mismatch between the JavaScript state (hardcoded to 30×30) and the HTML slider defaults (160×80). The grid was being built from the JS values at startup with the sliders never being read. Fixed by reading the slider values on page load and calling `autoFitZoom()` so the grid fits the viewport correctly from the start.

### "Drop or select" button not opening the file explorer
Clicking the reference image upload area did nothing on desktop. The dropzone was a `<label>` element that contained both the hidden file `<input>` and a `<button>` (the image clear/remove button). Browsers associate a label with the first labelable element they find — in this case the button, not the file input — so clicks never reached the file picker. Fixed by converting the dropzone to a `<div>` with an explicit JS click handler that programmatically triggers the file input, skipping clicks on the clear button.

### Hidden file inputs blocking programmatic activation
Both file inputs (upload and camera) used `style="display:none"`, which some browsers disallow for programmatically triggered file dialogs. Replaced with a `.visually-hidden` CSS class that renders the element invisible and off-screen while keeping it fully accessible and triggerable.

---

## New Features

### Typeable grid width and height
The width and height values displayed next to the sliders are now editable number inputs. Users can click and type a value directly rather than only dragging the slider. The slider position updates live as the user types. Values outside the allowed range (10–200) are rejected — the input highlights red until a valid value is entered.

### Practice Designs
Six pre-built tatreez patterns are now bundled with the app and accessible directly from the sidebar:

| Difficulty | Designs |
|------------|---------|
| Easy | Orange Branch, Flower of Nablus |
| Medium | Yafa Oranges, Risha Mosque |
| Hard | Holy Land Meadows, Radiant Grapes |

Clicking any design loads it into the grid instantly, automatically updating the dimensions, region, sliders, and pattern info panel. Designs are stored in a `practice/` directory and served via two new API endpoints:
- `GET /api/practice` — lists all available designs grouped by difficulty
- `GET /api/practice/{difficulty}/{filename}` — serves the full grid data for a specific design

### Create / Practice sidebar toggle
The sidebar now has a **Create / Practice** segmented toggle at the top. Switching to **Create** shows the full AI generation panel (prompt, image upload, style options, grid settings). Switching to **Practice** shows the practice designs panel with a short intro and difficulty-grouped design buttons. The toggle uses the same visual language as the existing tab controls throughout the app.

### Pattern info panel dismiss button
The pattern label that appears at the bottom of the canvas after loading a design (from AI generation, practice, or history) now has an **×** button in the top-right corner. Clicking it dismisses the panel. The panel reappears automatically when a new design is loaded.

---

## Documentation

### `CODEBASE.md`
Added a full codebase reference document covering:
- Tech stack and architecture overview
- Annotated directory structure
- Key files and their responsibilities
- All API routes with request/response details
- Data flow diagrams (generation, publishing, gallery loading)
- SQLite database schema
- Regional system overview
- localStorage keys reference
- Security features summary
- Environment variables

### `RELEASE_NOTES.md`
This file.
