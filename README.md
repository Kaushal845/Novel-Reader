# Phoenix Library on Vercel, card-free

| Piece | Replaces | Service |
|---|---|---|
| The site (`public/`) | `/` and `/api/novels` | **Vercel** Hobby |
| The PDFs | `/pdf/...` from `D:\kaushal\Media` | **Vercel Blob** (public store) |
| Reading progress | `reading_state.json` | **Upstash Redis** via Vercel (`api/state.js`) |

All three are on one Vercel account, and none asks for a card. Free limits for Blob on Hobby: about 1 GB storage and 10 GB transfer a month, a hard cap that is never charged. Check the Storage usage page, since Vercel's limits change.

> **Privacy / copyright:** the site and the PDF links are reachable by anyone who has them. Don't share the URL, and only upload books you have the right to host.

## Folder layout
```
public/            the website (index.html, config.js, library.json)
api/state.js       reading-progress API
uploader/          upload.mjs, sends PDFs to Blob and writes public/library.json
import_state.py    one-off import of your old reading_state.json
vercel.json
```
Only `public/` and `api/` are served. Your PDFs and `reading_state.json` are never published.

## 1. Deploy the site (empty library for now)
1. Push this folder to a GitHub repo (private is fine). `reading_state.json` is git-ignored.
2. vercel.com → **Add New → Project** → import the repo → leave the framework as **Other** → **Deploy**.

## 2. Create the two stores
In the Vercel project, open **Storage**.
1. **Create → Upstash → Redis**, pick the free plan, connect to the project.
2. **Create → Blob**, choose **Public**, connect to the project.

These add `KV_REST_API_*` and `BLOB_READ_WRITE_TOKEN` to the project's environment variables.

## 3. Upload your PDFs (needs Node.js 18+)
1. Get the token: project **Settings → Environment Variables** → reveal `BLOB_READ_WRITE_TOKEN`.
2. In PowerShell:
```
cd uploader
npm install
$env:BLOB_READ_WRITE_TOKEN="vercel_blob_rw_xxxxxxxx"
node upload.mjs "D:\kaushal\Media"
```
It uploads every PDF (subfolders become categories as before), skips files already uploaded, and writes `public/library.json` with a direct link per book. `node upload.mjs "D:\kaushal\Media" --dry` previews without uploading.

## 4. Publish the book list and turn on progress sync
```
git add public/library.json
git commit -m "library"
git push
```
Vercel redeploys on its own. Then, after the Redis store is connected, import your old positions once:
```
python import_state.py https://YOUR-PROJECT.vercel.app reading_state.json
```

## Adding books later
Put the PDF in your folder, rerun `node upload.mjs "D:\kaushal\Media"`, then commit and push `public/library.json`.

## Troubleshooting
- **Book won't open:** DevTools → Network → click the PDF request. If it's a CORS error, tell me and I'll proxy the PDFs through your site instead.
- **Upload fails over the limit:** the store is full (Hobby cap). Delete files in Storage → Blob, or use fewer/smaller books.
- **Hitting the monthly cap:** public Blob transfer stops until the 30-day window rolls over. Covers are cached in your browser, so it's mostly reading that uses transfer.
- **Progress doesn't sync:** check the Upstash env vars exist, then redeploy.
- The dashboard's Blob browser counts as operations. Use the script instead.
- Vercel Hobby is for personal, non-commercial use.
