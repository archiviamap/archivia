// Zamiana wierszy z Airtable na wpisy strony. Bez sieci i bez plików.
import { cities, columns, types } from "../config.js";

export const norm = (s) =>
  String(s).toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

const typeKeys = new Map(Object.entries(types).flatMap(([key, names]) => [key, ...names].map((n) => [norm(n), key])));

function text(v) {
  if (v == null) return "";
  if (Array.isArray(v)) return v.map(text).filter(Boolean).join(", ");
  if (typeof v === "object") return text(v.name ?? v.value ?? v.text ?? "");
  return String(v).trim();
}

const num = (v) => {
  const s = text(v).replace(",", ".");
  return s === "" ? NaN : Number(s);
};

const list = (v) => (Array.isArray(v) ? v : [v]).map(text).filter(Boolean);

// Rok ukończenia: "2012–2014" → 2014, "1956-63" → 1963, "1953, 2015 (renovation)" → 1953
export function completionYear(value) {
  const m = text(value).match(/\b(1\d{3}|20\d{2})(?:\s*[-–—]\s*(\d{4}|\d{2})\b)?/);
  if (!m) return null;
  if (!m[2]) return Number(m[1]);
  return Number(m[2].length === 2 ? m[1].slice(0, 2) + m[2] : m[2]);
}

const validCoords = (c) => c && Number.isFinite(c[0]) && Number.isFinite(c[1]) && Math.abs(c[0]) <= 90 && Math.abs(c[1]) <= 180;

export function convert(records) {
  const byName = new Map();
  for (const r of records) for (const f of Object.keys(r.fields)) byName.set(norm(f), f);
  const source = {};
  for (const [key, names] of Object.entries(columns)) source[key] = names.map((n) => byName.get(norm(n))).filter(Boolean);
  const pick = (r, key) => source[key].map((f) => r.fields[f]).find((v) => text(v) !== "" || (Array.isArray(v) && v.length));

  const buildings = [];
  const skipped = [];
  const ids = new Set();
  for (const r of records) {
    const name = text(pick(r, "name"));
    if (!name) {
      skipped.push({ record: r.id, reason: "brak nazwy" });
      continue;
    }
    const city = text(pick(r, "city"));
    if (cities && !cities.some((x) => norm(x) === norm(city))) continue;
    const c = [num(pick(r, "lat")), num(pick(r, "lng"))];
    if (!validCoords(c)) {
      skipped.push({ record: r.id, name, reason: "brak lub błąd współrzędnych" });
      continue;
    }
    const slug = norm(name).replace(/ /g, "-") || r.id;
    let id = slug;
    for (let i = 2; ids.has(id); i++) id = `${slug}-${i}`;
    ids.add(id);

    const caption = text(pick(r, "caption"));
    const photos = pick(r, "photos");
    const b = {
      id,
      name,
      types: [...new Set(list(pick(r, "type")).map((x) => typeKeys.get(norm(x)) || x))],
      architects: list(pick(r, "architect")),
      time: text(pick(r, "time")),
      year: completionYear(pick(r, "time")),
      city,
      lat: c[0],
      lng: c[1],
      photos: (Array.isArray(photos) ? photos : [])
        .filter((p) => p && p.url && (!p.type || p.type.startsWith("image/")))
        .map((p) => ({ attachment: p, caption })),
    };
    for (const key of ["address", "country", "history", "trivia", "name_en", "history_en", "trivia_en", "name_de", "history_de", "trivia_de"])
      b[key] = text(pick(r, key));
    buildings.push(b);
  }
  const used = new Set(Object.values(source).flat());
  return {
    buildings: buildings.sort((a, b) => a.name.localeCompare(b.name, "pl")),
    skipped,
    unused: [...byName.values()].filter((f) => !used.has(f)),
  };
}
