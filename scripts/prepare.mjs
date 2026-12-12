import fs from "node:fs";
fs.copyFileSync("LICENSE", "public/LICENSE.txt");
fs.copyFileSync(
  "node_modules/pdfjs-dist/build/pdf.worker.min.mjs",
  "public/pdf.worker.min.mjs",
);
const source = "public/csl/";
fs.writeFileSync(
  "tools/styles.json",
  JSON.stringify(
    Object.fromEntries(
      fs
        .readdirSync(source)
        .map((name) => [name, fs.readFileSync(source + name, "utf8")]),
    ),
  ),
);
