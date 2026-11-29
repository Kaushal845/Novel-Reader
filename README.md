# Novel Reader

| Piece | Service |
|---|---|
| Website (`public/`) | Vercel Hobby |
| Book list (`api/novels.js`) | reads your Vercel Blob store directly, no list file to maintain |
| PDFs | Vercel Blob, folder `book/` |
| Reading progress (`api/state.js`) | free Upstash Redis via Vercel |

## Deploying (books present in blob)

The repository layout matters to Vercel:

- `public/index.html` and `public/config.js` are the static site.
- `api/novels.js` and `api/state.js` are serverless functions, exposed at `/api/novels` and `/api/state`.
- `package.json` and `vercel.json` stay at the repository root.

Push these files to GitHub and let Vercel redeploy. In **Project → Storage**, make sure both stores are connected to the project: the **Blob** store (which provides `BLOB_STORE_ID`) and the **Upstash Redis** store.

## Adding books later
Upload the PDF into the `book` folder (or a subfolder like `book/Fantasy/`, which becomes the category) in the Blob dashboard. It appears on the site within about 10 minutes, since the list is cached to save free-plan operations. Pressing the rescan button earlier may still show the cached list.

## Notes
- The folder name is set at the top of `api/novels.js` (`book/`). To use another folder, set an env var `BLOB_PREFIX` (e.g. `books/`), or `BLOB_PREFIX=` (empty) for the whole store.
- The id of a book is its path inside `book/`, so `book/A Death in Tokyo--A Mystery.pdf` has id `A Death in Tokyo--A Mystery.pdf`. That is why your old saved positions still match.
- Titles come from file names (underscores become spaces).
- The Blob store must be **Public**, because the reader opens the PDF links directly. A private store won't work.
- Free limits: about 1 GB storage and 10 GB transfer a month, a hard cap that is never charged. Check Storage usage in Vercel.
