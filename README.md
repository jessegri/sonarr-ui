# Sonarr Series Browser (Vanilla JS UI)

A lightweight, modular, dependency‑free web UI for browsing Sonarr series data.  
This interface is designed for clarity, speed, and maintainability — ideal for homelab setups or anyone who wants a clean, customizable Sonarr browser.

---

## Features

### 🔍 Search & Filtering
- **Title search** (always visible)
- **Advanced Filter Drawer** (collapsible)
  - Status
  - Monitored
  - Year
  - Network
  - Original Language
  - Completion % ranges
  - Episode count (min/max)
  - File count (min/max)
  - Size on disk (min/max GB)
  - Added date range
  - Tag chips (multi‑select)

### 📊 Table Features
- Sortable columns (persistent)
- Resizable columns (persistent)
- Column visibility menu
- Clean, responsive layout

### 📁 Detail Panel
- Poster
- Overview
- Year, network, status, monitored
- Original language
- Tags
- Added date
- Episode/file counts
- Size on disk
- Completion bar

### 💾 Persistence
All UI state is saved in `localStorage`:
- Filters (basic + advanced)
- Active tags
- Column visibility + widths
- Sort column + direction
- Last opened detail panel

### 🧩 Architecture
- 100% vanilla JavaScript
- No frameworks, no build step
- Modular, maintainable file structure
- Static‑site friendly (can be served from any folder)

---

## Project Structure
