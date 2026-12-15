# Architecture

## Layers

```
┌──────────────────────────────────────────────────────────────┐
│  The app (index.html)                                          │
│  Browse and search · Catalogue · Add or edit · Check library  │
│  Merge and share · Change log · Settings · Back up/restore    │
├──────────────────────────────────────────────────────────────┤
│  Library model (class Library)                                │
│  Loads and saves records, the change log, settings, packs     │
├──────────────────────────────────────────────────────────────┤
│  Storage root: anything that behaves like a folder handle     │
│   • a folder on this computer   (browser folder access)       │
│   • a Library Server            (ServerDir → Server API)       │
│   • later: other back-ends      (cloud storage, a database…)   │
└──────────────────────────────────────────────────────────────┘
```

**The storage root is the one seam that matters.** Everything above it reads and writes through these operations:

- `getDirectoryHandle` and `getFileHandle`;
- `entries`, to list a folder;
- `removeEntry`, to delete;
- on files, `getFile` and `createWritable`.

The browser's own folder handles provide those for a local or Google Drive folder. `ServerDir` and `ServerFile` provide the same operations over the Library Server API (see `docs/SERVER-API.md`). A root can also offer optional fast paths, such as `readAllJSON(dir)` for loading a whole catalogue folder in one request; the app uses them when they're there.

To support a new place to keep libraries, write one more root class. Nothing else in the app needs to change.

## Data

A library is a plain folder:

- the material, in `Musicals/<Show>/`, `Choral and Other/<Artist>/<Album>/`, `Notebashes/<Show>/` and so on;
- `_library/`, holding one small JSON file per record plus the change log.

The same folder works:

- on Google Drive, opened with the app in Chrome or Edge;
- on a computer;
- on a Library Server, by copying the folder to the server's `LIBRARY_DIR`.

A backup made by the app is also a complete library.

Catalogue records have IDs made from their names (`w-the-great-gatsby`, `s-the-great-gatsby--for-her`), so the same work in two libraries lines up for merging. File records have random IDs and a SHA-256 fingerprint of their contents. Every record carries a `schema` number, so later versions can upgrade old records as they read them.

## Getting to a central server

Each step builds on the last; none needs the earlier work redone.

| Step | What changes | What stays the same |
|---|---|---|
| **1. Now: GitHub Pages** | The app is served at one address and installs as an app. Libraries stay on Google Drive and are opened from a computer | Everything |
| **2. A Library Server on your own domain** | Run `server/server.mjs` (or any server with the same API) on a small host. Copy the shared library's folder to it, and give members access keys. Phones and tablets then work fully, with no Google Drive needed | The app, the data format, the API |
| **3. Accounts instead of keys** | The server signs people in (for example with Google or email links) and hands the app a token, sent the same way as an access key. Roles (viewer, editor, curator) and per-library permissions are checked on the server | The app's storage layer: tokens are sent exactly as keys are |
| **4. Many libraries on one server** | The server hosts several libraries, for example `/libraries/<id>/api/v1/…`, each with its own members. A personal library can connect to several shared ones | The data format; Merge and share already works between any two roots |
| **5. Database and search on the server (only if needed)** | For very large libraries the server can index the catalogue in a database and add search endpoints. The app uses them when present and falls back to loading everything | The folder format stays the archive and backup format |

## Hosting the app vs hosting libraries

- **The app** is static files. GitHub Pages, any web host, or the Library Server itself can serve it. The reference server serves the app at `/` and the API at `/api/v1/`, so one address gives both.
- **Libraries** hold copyrighted material that must stay private. They are never put in this repository or on GitHub Pages; they live on Google Drive or on a Library Server that needs an access key.
