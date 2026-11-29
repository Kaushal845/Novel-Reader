# Phoenix Library on Vercel (card-free)

| Piece | Service |
|---|---|
| Website (`public/`) | Vercel Hobby |
| Book list (`api/novels.js`) | reads your Vercel Blob store directly, no list file to maintain |
| PDFs | Vercel Blob, folder `book/` |
| Reading progress (`api/state.js`) | free Upstash Redis via Vercel |

> **Privacy / copyright:** the site and the PDF links are reachable by anyone who has them. Don't share the URL, and only host books you have the right to.

## Deploying (your books are already in Blob → `book/`)

The repository layout matters to Vercel:

- `public/index.html` and `public/config.js` are the static site.
- `api/novels.js` and `api/state.js` are serverless functions, exposed at `/api/novels` and `/api/state`.
- `package.json` and `vercel.json` stay at the repository root.

Push these files to GitHub and let Vercel redeploy. In **Project → Storage**, make sure both stores are connected to the project: the **Blob** store (which provides `BLOB_STORE_ID`) and the **Upstash Redis** store.

**Check the deployment:** open `https://YOUR-PROJECT.vercel.app/api/novels`. It should return JSON listing your books with `url` links, not a 404. Then open the site itself.

To import old reading positions (once):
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
- **`/api/novels` returns 404:** confirm `api/novels.js` is in the deployed repository root's `api/` folder, then redeploy.
- **`/api/novels` returns an error:** check that the Blob store is connected to this Vercel project and redeploy after connecting it.
- **`/api/novels` shows an empty list:** the folder name doesn't match. Check the exact name in the Blob dashboard and set `BLOB_PREFIX`.
- **A book won't open:** DevTools → Network → click the PDF request. If it's a CORS error, tell me and I'll route PDFs through your site.
- **Progress doesn't sync:** check the Upstash env vars exist, then redeploy.
- Vercel Hobby is for personal, non-commercial use.
