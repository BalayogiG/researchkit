import Papa from "papaparse";
// Reject encrypted archives, ZIP64 and oversized declared expansion before XML parsing.
export function validateArchive(data: ArrayBuffer) {
  const v = new DataView(data);
  const bad = () => {
    throw Error("Use a valid, unencrypted XLSX file below 24 MB expanded.");
  };
  let end = v.byteLength - 22;
  while (
    end >= 0 &&
    end >= v.byteLength - 65557 &&
    v.getUint32(end, true) !== 0x06054b50
  )
    end--;
  if (end < 0 || v.getUint32(end, true) !== 0x06054b50) bad();
  const count = v.getUint16(end + 10, true);
  if (!count || count > 512) bad();
  let off = v.getUint32(end + 16, true),
    total = 0;
  for (let i = 0; i < count; i++) {
    if (
      off + 46 > end ||
      v.getUint32(off, true) !== 0x02014b50 ||
      v.getUint16(off + 8, true) & 1
    )
      bad();
    total += v.getUint32(off + 24, true);
    if (total > 24000000) bad();
    off +=
      46 +
      v.getUint16(off + 28, true) +
      v.getUint16(off + 30, true) +
      v.getUint16(off + 32, true);
  }
}
export function parseGrid(s: string) {
  if (s.length > 1000000 || s.includes("\0"))
    throw Error("Use plain text under one million characters.");
  const r = Papa.parse<string[]>(s, { skipEmptyLines: true, preview: 501 });
  if (r.errors.some((e) => e.type === "Quotes") || r.data.length > 500)
    throw Error("Check quoted cells and the 500 row limit.");
  return r.data;
}
export async function importGrid(f: File) {
  if (!f.name.toLowerCase().endsWith(".xlsx")) return parseGrid(await f.text());
  validateArchive(await f.arrayBuffer());
  const { readSheet } = await import("read-excel-file/browser");
  return (await readSheet(f)).map((row) => row.map((v) => String(v ?? "")));
}
