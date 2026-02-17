# 📘 Sonarr UI — Change Log

## Session Summary

This document captures all changes made during the development session, organized by file and feature area.

---

## 1. `index.html`
### Updates
- Rebuilt as a clean, modern drop‑in replacement.
- Corrected all script paths to match actual folder structure.
- Ensured `config.js` loads before `api.js`.
- Added:
  - Filter drawer toggle (`Filters ▾ / ▴`)
  - Sort controls (`sortField`, `sortDirection`)
  - Loading overlay and progress bar
  - Mini-progress UI for background refresh
- Updated table containers (`headerRow`, `rows`).
- Removed legacy references (e.g., `ui-detail.js`).

---

## 2. `config.js`
### Updates
- Confirmed correct placement next to `index.html`.
- Corrected script path in `index.html` to avoid `apiUrl undefined` errors.
- Verified object structure:
  ```js
  window.SONARR_CONFIG = {
    apiUrl: "...",
    apiKey: "..."
  };
  ```

---

## 3. `state.js`
### Updates
- Identified stale `COLUMN_VISIBILITY` state as cause of missing Title column.
- Reset `sonarr_state` in localStorage to resync with new column model.
- Verified:
  - `STATE.SORT_FIELD`
  - `STATE.SORT_DIRECTION`
  - `STATE.SELECT_MODE`
  are used by the new architecture.

---

## 4. `ui-table.js`
### Updates
- Confirmed compatibility with new architecture:
  - Dynamic header row generation
  - Inline detail row expansion
  - Column visibility logic
  - Sorting integration (via `STATE.SORT_FIELD` and `STATE.SORT_DIRECTION`)
- Verified detail expansion depends on Title column visibility.

---

## 5. `ui-filters.js`
### Updates
- Confirmed compatibility with new system.
- Verified:
  - Tag chip generation
  - Advanced filter population (year, network, language)
  - Filter event wiring
  - Integration with `applyFilters()`

---

## 6. `api.js`
### Updates
- Confirmed fully compatible with new UI.
- Verified:
  - Batch stats loading with progress callback
  - Tag and language mapping
  - Series + statistics merging
- No changes required.

---

## 7. `app.js`
### Major Updates (Full Drop‑In Replacement)
- Added full wiring for sorting:
  - `sortField` change handler
  - `sortDirection` change handler
  - `saveSort()` integration
- Synced dropdowns with persisted state.
- Ensured correct initialization order:
  - Filters
  - Column menu
  - Header row
  - Table rendering
- Ensured `applyFilters()` is called after:
  - Sorting changes
  - Selection mode changes
  - Initial load
- Integrated background refresh with soft updates.
- Cleaned up drawer toggle logic.

---

## 8. Multiselect
### Current Status
- Selection mode toggle works.
- Table highlights selected rows based on `STATE.SELECTED_IDS`.
- Row-click selection logic not yet implemented.
- Actions on selected series planned for next development phase.

---

## 9. Debugging & Stability Fixes
### Resolved Issues
- `apiUrl undefined` (config load order)
- `loadTags undefined` (api.js initialization failure)
- Title column missing (stale column visibility state)
- Detail expansion broken (Title column hidden)
- Filters not updating table (missing sort wiring)
- Sorting not working (missing event handlers)
- Multiselect not functional (pending row-click logic)
- Ensured all modules load in correct order

---

# End of Change Log