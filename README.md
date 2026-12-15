# Library App

An app for organising performance material: sheet music, backing tracks, notebashes, pro shots, monologues, plays, scripts and self tapes. It is built first for musical theatre performers, with a catalogue of works, songs, characters and writers that fills in details for you.

- **Search:** every file is searchable the same way, by show, writer, voice part, rep category, decade, genre, cut length and more.
- **Catalogue:** the catalogue knows about works and songs even when the library holds no files for them.
- **Sharing:** personal libraries and shared group libraries can merge with each other, and every change is logged.

**This repository holds the app's code only.** No library data or music files live here. A library is a folder (on Google Drive, a computer, or a Library Server), and its files never leave it.

## Using it

1. Open the app's web address, or `index.html` from a copy of this repository.
2. Choose where your library lives:
   - **A library folder** on your computer, such as a Google Drive folder through Google Drive for desktop. This needs Chrome or Edge on a laptop or desktop. Choosing an empty folder sets up a new library.
   - **A Library Server.** This works on any device, phones included. Enter the server's address and your access key.
3. To keep it as an app, use **Install the Library App** on the start screen. You can also use the browser's own install option (Chrome or Edge: the install icon in the address bar; phone: *Add to Home Screen*). It then opens in its own window, with its own icon, and starts even without a connection.

## What's here

| Path | What it is |
|---|---|
| `index.html` | The whole app: one self-contained page with no build step and no dependencies |
| `manifest.webmanifest`, `sw.js`, `icons/` | What makes it installable as an app and able to open offline |
| `server/server.mjs` | The Library Server: a small reference server that keeps a library on disk and serves it to the app over the Library Server API. Needs Node 18+, no dependencies |
| `docs/ARCHITECTURE.md` | How the app is put together, and the route from here to a central server |
| `docs/SERVER-API.md` | The Library Server API that any server must provide |
| `docs/DEPLOY.md` | Putting the app on GitHub Pages, adding a custom domain, and running a Library Server |

## Status

- **Built:** working with a shared library on Google Drive and with the reference Library Server.
- **Not built yet:** accounts and permissions beyond access keys, and a hosted central server (see `docs/ARCHITECTURE.md`).
