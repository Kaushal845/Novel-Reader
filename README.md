# Phoenix Library on Vercel (card-free)

| Piece | Service |
|---|---|
| Website (`public/`) | Vercel Hobby |
| Book list (`api/novels.js`) | reads your Vercel Blob store directly, no list file to maintain |
| PDFs | Vercel Blob, folder `book/` |
| Reading progress (`api/state.js`) | free Upstash Redis via Vercel |

> **Privacy / copyright:** the site and the PDF links are reachable by anyone who has them. Don't share the URL, and only host books you have the right to.

## What to do now (your books are already in Blob → `book/`)

1. **Put these files in your GitHub repo**, replacing the old ones, then commit and push:
   - new: `api/novels.js`, `package.json`
   - replaced: `vercel.json`, `public/index.html`, `public/config.js`
   - delete: `public/library.json` and the `uploader/` folder, which are no longer needed
2. Vercel redeploys on its own. In **Project → Storage**, make sure both stores are connected to the project: the **Blob** store (gives `BLOB_STORE_ID`) and the **Upstash Redis** store.
3. **Check it works:** open `https://YOUR-PROJECT.vercel.app/api/novels`. You should see JSON listing your books with `url` links. Then open the site itself.
4. **Import your old reading positions** (once):
   ```
   python import_state.py https://YOUR-PROJECT.vercel.app reading_state.json
   ```

## Adding books later
Upload the PDF into the `book` folder (or a subfolder like `book/Fantasy/`, which becomes the category) in the Blob dashboard. It appears on the site within about 10 minutes, since the list is cached to save free-plan operations. Pressing the rescan button earlier may still show the cached list.

## Notes
- The folder name is set at the top of `api/novels.js` (`book/`). To use another folder, set an env var `BLOB_PREFIX` (e.g. `books/`), or `BLOB_PREFIX=` (empty) for the whole store.
- The id of a book is its path inside `book/`, so `book/A Death in Tokyo--A Mystery.pdf` has id `A Death in Tokyo--A Mystery.pdf`. That is why your old saved positions still match.
- Titles come from file names (underscores become spaces).
- The Blob store must be **Public**, because the reader opens the PDF links directly. A private store won't work.
- Free limits: about 1 GB storage and 10 GB transfer a month, a hard cap that is never charged. Check Storage usage in Vercel.

## Troubleshooting
- **`/api/novels` returns an error:** the message says why. Usually the Blob store isn't connected to the project (no `BLOB_STORE_ID`), or the project wasn't redeployed after connecting it.
- **`/api/novels` shows an empty list:** the folder name doesn't match. Check the exact name in the Blob dashboard and set `BLOB_PREFIX`.
- **A book won't open:** DevTools → Network → click the PDF request. If it's a CORS error, tell me and I'll route PDFs through your site.
- **Progress doesn't sync:** check the Upstash env vars exist, then redeploy.
- Vercel Hobby is for personal, non-commercial use.
