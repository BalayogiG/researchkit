import CSL from "citeproc";
import styles from "./styles.json";
import { Spec, fields, check, Editor, Data } from "../ui/base";
import { Button } from "../ui/button";
const example = {
  query: "10.1038/171737a0",
  style: "APA",
  title:
    "Molecular Structure of Nucleic Acids: A Structure for Deoxyribose Nucleic Acid",
  authors: "Watson, J. D.; Crick, F. H. C.",
  year: "1953",
  source: "Nature",
  volume: "171",
  issue: "4356",
  pages: "737-738",
  doi: "10.1038/171737a0",
  url: "https://doi.org/10.1038/171737a0",
  kind: "article-journal",
  publisher: "",
  oa: "",
};
const templates = {
  APA: styles["apa.csl"],
  MLA: styles["modern-language-association.csl"],
  IEEE: styles["ieee.csl"],
  Chicago: styles["chicago-author-date.csl"],
  Harvard: styles["harvard-cite-them-right.csl"],
};
async function json(url: string) {
  const r = await fetch(url, { signal: AbortSignal.timeout(12000) });
  check(
    r.ok,
    "Metadata unavailable. Check the identifier or enter the details manually.",
  );
  return r.json();
}
export async function lookup(query: string) {
  const q = query
      .trim()
      .replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")
      .replace(/^doi:\s*/i, ""),
    isbn = q.replace(/[ -]/g, "");
  const base = {
    ...Object.fromEntries(Object.keys(example).map((k) => [k, ""])),
    query,
  };
  if (/^(?:\d{9}[\dxX]|\d{13})$/.test(isbn)) {
    const b = (
      await json(
        "https://openlibrary.org/api/books?format=json&jscmd=data&bibkeys=ISBN:" +
          isbn,
      )
    )["ISBN:" + isbn];
    check(b, "ISBN not found.");
    return {
      ...base,
      kind: "book",
      title: b.title,
      authors: b.authors?.map((x: Data) => x.name).join("; ") || "",
      year: b.publish_date?.match(/\d{4}/)?.[0] || "",
      publisher: b.publishers?.[0]?.name || "",
      url: b.url,
    };
  }
  if (/^https?:\/\//i.test(q))
    return { ...base, kind: "webpage", url: new URL(q).href };
  check(
    /^10\.\d{4,9}\/\S+$/i.test(q),
    "Enter a valid DOI, ISBN or web address.",
  );
  const id = encodeURIComponent(q),
    b = (await json("https://api.crossref.org/works/" + id)).message;
  const oa = await json(
    "https://api.openalex.org/works/https://doi.org/" + id,
  ).catch(() => null);
  return {
    ...base,
    kind: "article-journal",
    doi: b.DOI,
    title: b.title?.[0] || "",
    authors:
      b.author
        ?.map(
          (x: Data) => [x.family, x.given].filter(Boolean).join(", ") || x.name,
        )
        .join("; ") || "",
    year: String(b.issued?.["date-parts"]?.[0]?.[0] || ""),
    source: b["container-title"]?.[0] || "",
    pages: b.page || "",
    volume: b.volume || "",
    issue: b.issue || "",
    url: b.URL,
    oa: oa?.open_access?.oa_url || "",
  };
}
function Input(e: Editor) {
  const { d, u, run } = e;
  return (
    <>
      {fields(e, { query: "DOI, ISBN or URL" })}
      <Button
        onClick={() =>
          run(async () => u({ ...(await lookup(d.query)), style: d.style }))
        }
      >
        Load identifier
      </Button>
      {d.doi && (
        <a className="underline" href={"https://doi.org/" + encodeURI(d.doi)}>
          Resolve DOI ↗
        </a>
      )}
      {/^https?:\/\//.test(d.oa) && (
        <a className="underline" href={d.oa}>
          Open access ↗
        </a>
      )}
      {fields(e, {
        style: ["Style", ...Object.keys(templates)],
        kind: ["Type", "article-journal", "book", "webpage"],
        title: "Title",
        authors: "Authors (Family, Given separated by semicolons)",
        year: "Year",
        source: "Journal or site",
        publisher: "Publisher",
        volume: "Volume",
        issue: "Issue",
        pages: "Pages",
        doi: "DOI",
        url: "URL",
      })}
    </>
  );
}
export default {
  example,
  help: "Load sends identifiers to Crossref, OpenAlex or Open Library. For ordinary URLs enter the title and author manually. Check imported fields before citing.",
  Input,
  result(d) {
    check(
      d.title.trim() && (!d.year || /^\d{4}$/.test(d.year)),
      "Enter a title and an optional four-digit year.",
    );
    const authors: string[] = d.authors
      .split(";")
      .map((s: string) => s.trim())
      .filter(Boolean);
    const item = {
      id: "1",
      type: d.kind,
      title: d.title,
      author: authors.map((a) => {
        const [family, given] = a.split(/,\s*/);
        return given ? { family, given } : { literal: a };
      }),
      issued: d.year ? { "date-parts": [[+d.year]] } : undefined,
      "container-title": d.source,
      publisher: d.publisher,
      volume: d.volume,
      issue: d.issue,
      page: d.pages,
      DOI: d.doi,
      URL: d.url,
    };
    const engine = new CSL.Engine(
      { retrieveLocale: () => styles["en.xml"], retrieveItem: () => item },
      templates[d.style],
    );
    engine.setOutputFormat("text");
    engine.updateItems(["1"]);
    const text = engine.makeBibliography()[1].join("").trim();
    const book = d.kind === "book",
      web = d.kind === "webpage";
    const tags = {
      title: d.title,
      author: authors.join(" and "),
      journal: d.source,
      publisher: d.publisher,
      year: d.year,
      volume: d.volume,
      number: d.issue,
      pages: d.pages,
      doi: d.doi,
      url: d.url,
    };
    return {
      text,
      files: {
        BibTeX:
          "@" +
          (book ? "book" : web ? "misc" : "article") +
          "{ref" +
          d.year +
          ",\n" +
          Object.entries(tags)
            .filter(([, v]) => v)
            .map(
              ([k, v]) =>
                "  " + k + " = {" + String(v).replace(/[{}]/g, "") + "}",
            )
            .join(",\n") +
          "\n}",
        RIS: [
          "TY  - " + (book ? "BOOK" : web ? "ELEC" : "JOUR"),
          "TI  - " + d.title,
          ...authors.map((a) => "AU  - " + a),
          "PY  - " + d.year,
          "JO  - " + d.source,
          "VL  - " + d.volume,
          "IS  - " + d.issue,
          "SP  - " + d.pages,
          "PB  - " + d.publisher,
          "DO  - " + d.doi,
          "UR  - " + d.url,
          "ER  - ",
        ].join("\n"),
      },
    };
  },
} satisfies Spec;
