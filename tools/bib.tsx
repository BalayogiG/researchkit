import { parseBib } from "./parseBib";
import { Spec, Upload, fields, check, Data } from "../ui/base";
export default {
  example: {
    bib: "@article{old, author={Watson, J. D. and Crick, F. H. C.}, year={1953}, title={Molecular Structure of Nucleic Acids}, journal={Nature}}",
  },
  help: "Normalizes keys to author and year. Keeps the first matching DOI or title and year. Review warnings before export.",
  Input: (e) => (
    <>
      <Upload
        e={e}
        accept=".bib"
        on={async (f) => e.u({ bib: await f.text() })}
      />
      {fields(e, { bib: "~BibTeX" })}
    </>
  ),
  result(d) {
    check(d.bib.length <= 500000, "Limit input to 500,000 characters.");
    const seen = new Set(),
      keys = new Set(),
      warnings: string[] = [],
      out: string[] = [];
    try {
      for (const entry of parseBib(d.bib + "\n")) {
        const t: Data = Object.fromEntries(
          Object.entries(entry.entryTags).map(([k, v]) => [k.toLowerCase(), v]),
        );
        const id = (
          t.doi ||
          (t.title && t.title + t.year) ||
          entry.citationKey
        ).toLowerCase();
        if (seen.has(id)) {
          warnings.push("Duplicate removed · " + entry.citationKey);
          continue;
        }
        seen.add(id);
        const base =
          (t.author || "anon").split(/[, ]/)[0].replace(/\W/g, "") +
          (t.year || "nd");
        let key = base,
          i = 1;
        while (keys.has(key)) key = base + ++i;
        keys.add(key);
        for (const k of [
          "title",
          "author",
          "year",
          ...(entry.entryType === "article" ? ["journal"] : []),
        ])
          if (!t[k]) warnings.push(key + " missing " + k);
        out.push(
          "@" +
            entry.entryType.toLowerCase() +
            "{" +
            key +
            ",\n" +
            Object.keys(t)
              .sort()
              .map((k) => "  " + k + " = {" + t[k] + "}")
              .join(",\n") +
            "\n}",
        );
      }
    } catch {
      throw Error(
        "Check braces. Use plain entries without string concatenation, comments or preambles.",
      );
    }
    check(out.length, "Enter at least one reference.");
    const text = out.join("\n\n");
    return {
      text,
      preview: (
        <>
          <p>{warnings.join(" · ")}</p>
          <pre>{text}</pre>
        </>
      ),
    };
  },
} satisfies Spec;
