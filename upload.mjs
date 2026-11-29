// Uploads every PDF in your folder to your Vercel Blob store and writes public/library.json.
//
//   PowerShell:  $env:BLOB_READ_WRITE_TOKEN="vercel_blob_rw_..."
//                node upload.mjs "D:\kaushal\Media"
//
// Re-run any time you add books: files already in the store (same size) are skipped.
// Add --dry to preview without uploading.
import { put, list } from "@vercel/blob";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const dry = args.includes("--dry");
const folder = path.resolve(args.find(a => !a.startsWith("--")) || "D:\\kaushal\\Media");
const token = process.env.BLOB_READ_WRITE_TOKEN;
const outFile = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "library.json");

if (!dry && !token) { console.error("Set BLOB_READ_WRITE_TOKEN first (see README step 3)."); process.exit(1); }
if (!fs.existsSync(folder)) { console.error("Folder not found: " + folder); process.exit(1); }

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(full);
    else if (e.name.toLowerCase().endsWith(".pdf")) yield full;
  }
}
const prettyTitle = stem => (stem.replace(/_+/g, " ").replace(/\s+/g, " ").trim() || stem);
const mb = n => (n / 1e6).toFixed(1) + " MB";

// what is already uploaded?
const existing = new Map();
if (!dry) {
  let cursor;
  do {
    const r = await list({ token, cursor, limit: 1000 });
    r.blobs.forEach(b => existing.set(b.pathname, { size: b.size, url: b.url }));
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
}

const files = [...walk(folder)];
const totalBytes = files.reduce((n, f) => n + fs.statSync(f).size, 0);
console.log(`${files.length} PDFs, ${(totalBytes / 1e9).toFixed(2)} GB`);
if (totalBytes > 1e9) console.warn("! Over 1 GB: the free Hobby Blob store may refuse uploads. Check Storage usage in Vercel.");

const books = [];
let i = 0;
for (const full of files) {
  i++;
  const id = path.relative(folder, full).split(path.sep).join("/");
  const st = fs.statSync(full);
  const parts = id.split("/");
  let url;
  const have = existing.get(id);
  if (dry) url = "https://example.public.blob.vercel-storage.com/" + id.split("/").map(encodeURIComponent).join("/");
  else if (have && have.size === st.size) { url = have.url; console.log(`[${i}/${files.length}] skip   ${id}`); }
  else {
    process.stdout.write(`[${i}/${files.length}] upload ${id} (${mb(st.size)}) ... `);
    const blob = await put(id, fs.createReadStream(full), {
      access: "public", addRandomSuffix: false, allowOverwrite: true,
      contentType: "application/pdf", multipart: st.size > 8e6, token,
    });
    url = blob.url; console.log("done");
  }
  books.push({
    id, url,
    title: prettyTitle(path.basename(id, path.extname(id))),
    category: parts.length > 1 ? parts[0] : "Uncategorized",
    size: st.size, added: Math.floor(st.mtimeMs / 1000),
  });
}
books.sort((a, b) => a.title.toLowerCase().localeCompare(b.title.toLowerCase()));
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify({ root: "your Vercel Blob store", books }, null, 1));
console.log("Wrote " + outFile);
