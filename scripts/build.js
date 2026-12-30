// Buduje stronę do katalogu dist/: pobiera wpisy i zdjęcia z Airtable.
// Linki do zdjęć z Airtable wygasają po kilku godzinach, dlatego zdjęcia są zapisywane razem ze stroną.
import { createHash } from "node:crypto";
import { cp, mkdir, readFile, readdir, rm, writeFile, access } from "node:fs/promises";
import sharp from "sharp";
import { airtable } from "../config.js";
import { convert } from "./convert.js";

const API = process.env.AIRTABLE_API || "https://api.airtable.com/v0";
const token = process.env.AIRTABLE_TOKEN;
const CACHE = ".cache/photos";
const SIZES = { full: 1800, thumb: 600 };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, options, tries = 3) {
  for (let i = 1; ; i++) {
    let res, error;
    try {
      res = await fetch(url, { ...options, signal: AbortSignal.timeout(60_000) });
      if (res.ok) return res;
      error = new Error(`HTTP ${res.status}`);
    } catch (e) {
      error = e;
    }
    if (i >= tries || (res && res.status !== 429 && res.status < 500)) throw error;
    await sleep(res?.status === 429 ? 31_000 : 2_000 * i);
  }
}

async function fetchRecords() {
  if (!token) throw new Error("Brakuje klucza AIRTABLE_TOKEN (GitHub: Settings → Secrets and variables → Actions).");
  const records = [];
  let offset;
  do {
    const url = new URL(`${API}/${airtable.base}/${airtable.table}`);
    url.searchParams.set("pageSize", "100");
    if (airtable.view) url.searchParams.set("view", airtable.view);
    if (offset) url.searchParams.set("offset", offset);
    let page;
    try {
      page = await (await get(url, { headers: { Authorization: `Bearer ${token}` } })).json();
    } catch (e) {
      throw new Error(`Airtable nie zwróciło danych (${e.message}). 401 lub 403: sprawdź klucz i jego dostęp do bazy. 429: limit zapytań.`);
    }
    records.push(...page.records);
    offset = page.offset;
  } while (offset);
  return records;
}

const exists = (p) => access(p).then(() => true, () => false);

async function preparePhoto(att) {
  const base = att.id.replace(/[^\w-]/g, "");
  const files = Object.fromEntries(Object.keys(SIZES).map((s) => [s, `${base}-${s}.jpg`]));
  const ready = await Promise.all(Object.values(files).map((f) => exists(`${CACHE}/${f}`)));
  if (!ready.every(Boolean)) {
    // Gdy formatu oryginału (np. HEIC) nie da się odczytać, używamy podglądu JPG z Airtable.
    const sources = [att.url, att.thumbnails?.full?.url].filter(Boolean);
    let done = false, last;
    for (const src of sources) {
      try {
        const input = Buffer.from(await (await get(src)).arrayBuffer());
        // sharp pomija metadane, więc położenie GPS ze zdjęcia nie trafia na stronę
        for (const [size, px] of Object.entries(SIZES)) {
          const out = await sharp(input).rotate().resize(px, px, { fit: "inside", withoutEnlargement: true }).flatten({ background: "#fff" }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
          await writeFile(`${CACHE}/${files[size]}`, out);
        }
        done = true;
        break;
      } catch (e) {
        last = e;
      }
    }
    if (!done) throw last;
  }
  return files;
}

const { buildings, skipped, unused } = convert(await fetchRecords());
// Pusty wynik to prawie zawsze błąd ustawień. Przerywamy, a na stronie zostaje poprzednia wersja.
if (!buildings.length) {
  throw new Error(`Żaden wiersz nie nadaje się do publikacji. Pominięte: ${JSON.stringify(skipped)}. Nierozpoznane kolumny: ${unused.join(", ")}`);
}

await rm("dist", { recursive: true, force: true });
await cp("site", "dist", { recursive: true });
await mkdir("dist/photos", { recursive: true });
await mkdir(CACHE, { recursive: true });

const used = new Set();
let failed = 0;
async function publishPhotos(b) {
  const photos = [];
  for (const { attachment, caption } of b.photos) {
    try {
      const files = await preparePhoto(attachment);
      for (const f of Object.values(files)) {
        used.add(f);
        await cp(`${CACHE}/${f}`, `dist/photos/${f}`);
      }
      photos.push({ full: `photos/${files.full}`, thumb: `photos/${files.thumb}`, caption });
    } catch (e) {
      failed++;
      console.warn(`Pominięte zdjęcie: ${b.name} (${e.message})`);
    }
  }
  b.photos = photos;
}
const queue = [...buildings];
await Promise.all(Array.from({ length: 6 }, async () => {
  while (queue.length) await publishPhotos(queue.shift());
}));
// Pojedyncze błędne zdjęcie można pominąć, ale strona bez zdjęć nie powinna zastąpić działającej.
if (failed && !used.size) throw new Error("Nie udało się pobrać żadnego zdjęcia.");
for (const f of await readdir(CACHE)) if (!used.has(f)) await rm(`${CACHE}/${f}`);

// Adres stylów i skryptów zawiera skrót ich treści, więc po zmianie przeglądarka
// pobiera nowy plik zamiast brać stary z pamięci podręcznej.
let html = await readFile("dist/index.html", "utf8");
for (const [attr, name] of html.matchAll(/(?:href|src)="([\w./-]+\.(?:css|js))"/g)) {
  const hash = createHash("sha256").update(await readFile(`dist/${name}`)).digest("hex").slice(0, 10);
  html = html.replace(attr, attr.replace(name, `${name}?v=${hash}`));
}
await writeFile("dist/index.html", html);

const json = JSON.stringify({ buildings }, null, 1);
await writeFile("dist/data.json", json);
// Kopia zapasowa wpisów w repozytorium
await mkdir("data", { recursive: true });
if ((await readFile("data/buildings.json", "utf8").catch(() => "")) !== json) await writeFile("data/buildings.json", json);

console.log(`Opublikowane: ${buildings.length}, zdjęcia: ${used.size / 2}`);
for (const s of skipped) console.log(`Pominięty wiersz: ${s.name || s.record} (${s.reason})`);
if (unused.length) console.log(`Kolumny nieużywane na stronie: ${unused.join(", ")}`);
