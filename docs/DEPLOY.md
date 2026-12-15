# Deploying

## 1. The app on GitHub Pages

1. Create a repository on GitHub (for example `library-app`) and upload the contents of this folder to it: `index.html`, `manifest.webmanifest`, `sw.js`, `.nojekyll`, `icons/`, `docs/` and `server/`. GitHub Pages on a free account needs the repository to be **public**. That's fine, because the repository holds only the app's code and never any library or music files.
2. In the repository, go to **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
3. After a minute the app is live at `https://<your-username>.github.io/library-app/`. Open it in Chrome or Edge and choose your library folder as usual, or install it with **Install the Library App**.

**Updating:** replace `index.html` with the new version. Also change `VERSION` in `sw.js` (any new value, such as the date), so installed copies fetch the update.

## 2. Your own domain

1. In **Settings → Pages → Custom domain**, enter the domain (for example `library.example.com`) and save. GitHub adds a `CNAME` file to the repository.
2. At your domain registrar, add a DNS record:
   - **For a subdomain** (`library.example.com`): a `CNAME` record pointing to `<your-username>.github.io`.
   - **For the bare domain** (`example.com`): `A` records pointing to GitHub's Pages addresses, listed in GitHub's "Managing a custom domain" guide.
3. When the domain shows as verified, tick **Enforce HTTPS**.

Browsers keep installed apps and remembered folders per web address. After moving to the domain, choose the library folder once more and reinstall the app from the new address.

## 3. A Library Server (step 2 of the roadmap)

The Library Server lets every device, phones included, use a shared library without Google Drive.

1. **A host:** any small machine that can run Node 18 or newer, such as a small VPS or a spare computer that stays on.
2. **The library:** copy the shared library folder (everything, including `_library/`) to the host, for example `/srv/library`. A backup made from the app's Settings works too.
3. **Access keys:** create `keys.json`. Use long random keys, and keep this file private.

   ```json
   {"keys":[
     {"key":"a-long-random-key-for-editors","name":"Editors","role":"editor"},
     {"key":"another-long-random-key","name":"Members","role":"viewer"}
   ]}
   ```
4. **Start it:**

   ```
   LIBRARY_DIR=/srv/library KEYS_FILE=/srv/keys.json PORT=8787 ALLOW_ORIGIN=https://library.example.com node server/server.mjs
   ```
5. **HTTPS:** put the server behind HTTPS, either with a reverse proxy such as Caddy or nginx, or with your host's HTTPS option. Browsers won't let an `https://` app talk to an `http://` server.
6. **Connecting:** in the app, choose **Connect to a library server**, then enter the server's address and a key.

The server also serves the app at its root. So one address, for example `https://library.example.com`, can give both the app and the library, and the GitHub Pages copy can stay as a public mirror of the app.

**Backups on a server:** copy the library folder somewhere safe on a schedule (a nightly copy or `rsync` is enough). The folder is the complete library.
