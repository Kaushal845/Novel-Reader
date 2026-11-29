// Vercel serverless function: lists the PDFs in your Blob store, so no library.json is needed.
// Runs on Vercel, where the SDK signs in automatically (BLOB_STORE_ID + OIDC, or BLOB_READ_WRITE_TOKEN).
//
// PREFIX = the folder in your Blob store that holds the books. It is stripped from each book's id,
// so "book/Fantasy/Mistborn.pdf" becomes id "Fantasy/Mistborn.pdf" with category "Fantasy",
// exactly like subfolders did on your PC. Set the env var BLOB_PREFIX to change it ("" = whole store).
const PREFIX = process.env.BLOB_PREFIX !== undefined ? process.env.BLOB_PREFIX : "book/";

const pretty = stem => (stem.replace(/_+/g, " ").replace(/\s+/g, " ").trim() || stem);

module.exports = async (req, res) => {
  try {
    const { list } = await import("@vercel/blob");
    const blobs = [];
    let cursor;
    do {
      const r = await list({ prefix: PREFIX, cursor, limit: 1000 });
      blobs.push(...r.blobs);
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);

    const books = blobs
      .filter(b => b.pathname.toLowerCase().endsWith(".pdf"))
      .map(b => {
        const id = b.pathname.startsWith(PREFIX) ? b.pathname.slice(PREFIX.length) : b.pathname;
        const parts = id.split("/");
        return {
          id,
          url: b.url,
          title: pretty(parts[parts.length - 1].replace(/\.pdf$/i, "")),
          category: parts.length > 1 ? parts[0] : "Uncategorized",
          size: b.size,
          added: Math.floor(new Date(b.uploadedAt).getTime() / 1000) || 0,
        };
      })
      .filter(b => b.id && !b.id.includes(":") && !b.id.includes("\\"))
      .sort((a, b) => a.title.toLowerCase().localeCompare(b.title.toLowerCase()));

    // Listing counts as a Blob "operation" on the free plan, so let the CDN cache it for 10 minutes.
    res.setHeader("Cache-Control", "s-maxage=600, stale-while-revalidate=86400");
    res.status(200).json({ root: "your Vercel Blob store (folder: " + PREFIX + ")", books });
  } catch (e) {
    console.error(e);
    res.setHeader("Cache-Control", "no-store");
    res.status(500).send("Could not list books: " + (e && e.message ? e.message : e));
  }
};
