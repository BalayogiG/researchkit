import tracker from "../tools/tracker";
import journal from "../tools/journal";
import pdf from "../tools/pdf";
import panel from "../tools/panel";
import sample from "../tools/sample";
import stats from "../tools/stats";
import words from "../tools/words";
import doi from "../tools/doi";
import bib from "../tools/bib";
import metric from "../tools/metric";
import equation from "../tools/equation";
import citation from "../tools/citation";
import { useState, useEffect, useRef } from "react";
import { get, set } from "./storage";
import { Copy, Download, RotateCcw } from "lucide-react";
import { Button } from "./button";
import { Data, Result, Spec } from "./base";
import { registry } from "../registry";
import table from "../tools/table";
import figure from "../tools/figure";
import rebuttal from "../tools/rebuttal";
const specs: Record<string, Spec> = {
  tracker,
  journal,
  pdf,
  panel,
  sample,
  stats,
  words,
  doi,
  bib,
  metric,
  equation,
  citation,
  table,
  figure,
  rebuttal,
};
export default function Work({ tool: t }: { tool: (typeof registry)[number] }) {
  const s = specs[t.id],
    key = "draft-" + t.id,
    [d, setDraft] = useState(s.example),
    [ready, setReady] = useState(false),
    [msg, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [fmt, setFormat] = useState(t.formats[0]);
  useEffect(() => {
    if (s.volatile) {
      setReady(true);
      return;
    }
    get(key)
      .then((x) => {
        if (x) setDraft(x);
        setReady(true);
      })
      .catch(() => {
        setReady(true);
        setMessage("Storage unavailable");
      });
  }, []);
  const current = useRef(d);
  current.current = d;
  function update(p: Data, reset = false) {
    const x = reset ? p : { ...current.current, ...p };
    current.current = x;
    setDraft(x);
    setMessage("");
    if (ready && !s.volatile)
      set(key, x).catch(() => setMessage("Unable to save draft"));
  }
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setMessage(String(e));
    } finally {
      setBusy(false);
    }
  }
  let r: Result | undefined,
    error = "";
  try {
    r = s.result(d);
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  const content = r?.files?.[fmt] ?? r?.text ?? "";
  async function save() {
    if (!r) return;
    let file = content;
    if (r.download) file = await r.download(fmt);
    else if (fmt === "DOCX") {
      const { Document, Packer, Paragraph, HeadingLevel, TextRun } =
        await import("docx");
      file = await Packer.toBlob(
        new Document({
          sections: [
            {
              children: r.text.split("\n").map(
                (text) =>
                  new Paragraph({
                    heading: text.startsWith("# ")
                      ? HeadingLevel.HEADING_1
                      : text.startsWith("## ")
                        ? HeadingLevel.HEADING_2
                        : text.startsWith("### ")
                          ? HeadingLevel.HEADING_3
                          : undefined,
                    children: text
                      .replace(/^#+ /, "")
                      .split("**")
                      .map(
                        (part, i) =>
                          new TextRun({ text: part, bold: i % 2 === 1 }),
                      ),
                  }),
              ),
            },
          ],
        }),
      );
    } else if (fmt === "PDF") {
      window.print();
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      typeof file === "string"
        ? new Blob([file], { type: "text/plain;charset=utf-8" })
        : file,
    );
    a.download =
      t.id +
      "." +
      ({
        LaTeX: "tex",
        Markdown: "md",
        Python: "py",
        BibTeX: "bib",
        MathML: "mml",
      }[fmt] || fmt.toLowerCase());
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  return (
    <>
      <p className="mb-5">
        <strong>
          {t.processing} · {s.volatile ? "Session only" : "Local draft"}
        </strong>{" "}
        — {s.help}
      </p>
      <div className="split">
        <section className="panel">
          <div className="flex justify-between items-center">
            <h3>Input</h3>
            <Button
              disabled={busy || !ready}
              onClick={() => {
                if (confirm("Replace this draft with the example?"))
                  update(s.example, true);
              }}
            >
              <RotateCcw />
              Reset
            </Button>
          </div>
          <fieldset className="grid gap-4 min-w-0" disabled={busy || !ready}>
            <s.Input d={d} u={update} run={run} />
          </fieldset>
        </section>
        <section className="panel">
          <h3>Result</h3>
          {error ? (
            <p role="alert">{error}</p>
          ) : (
            (r?.preview ??
            (fmt === "PDF" || fmt === "DOCX" ? (
              <div>
                {r?.text.split("\n").map((line, i) => (
                  <div
                    key={i}
                    className={
                      line.startsWith("#")
                        ? "font-bold mt-4 text-lg"
                        : "min-h-3 break-words"
                    }
                  >
                    {line
                      .replace(/^#+ /, "")
                      .split("**")
                      .map((x, j) =>
                        j % 2 ? <strong key={j}>{x}</strong> : x,
                      )}
                  </div>
                ))}
              </div>
            ) : (
              <pre>{typeof content === "string" ? content : r?.text}</pre>
            )))
          )}
          <div className="flex flex-wrap gap-2 print:hidden">
            <select
              aria-label="Export format"
              style={{ width: "auto" }}
              value={fmt}
              onChange={(e) => setFormat(e.target.value)}
            >
              {t.formats.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
            <Button
              disabled={!r || busy}
              onClick={() =>
                run(async () => {
                  await navigator.clipboard.writeText(
                    typeof content === "string" ? content : r!.text,
                  );
                  setMessage("Copied");
                })
              }
            >
              <Copy />
              Copy
            </Button>
            <Button
              variant="default"
              disabled={!r || busy}
              onClick={() => run(save)}
            >
              <Download />
              {fmt === "PDF" && !r?.download ? "Print / PDF" : "Export"}
            </Button>
          </div>
          <div role="status">{busy ? "Processing…" : msg}</div>
        </section>
      </div>
    </>
  );
}
