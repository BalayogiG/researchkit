import { importGrid, parseGrid } from "./imports";
import Papa from "papaparse";
import { Spec, fields, Upload, check } from "../ui/base";
import { Button } from "../ui/button";
const tex = (s: string) =>
  s.replace(
    /[#$%&_{}~^\\]/g,
    (c) =>
      ({
        "~": "\\textasciitilde{}",
        "^": "\\textasciicircum{}",
        "\\": "\\textbackslash{}",
      })[c] || "\\" + c,
  );
export default {
  example: {
    a: [
      ["Method", "Accuracy", "Recall"],
      ["Baseline", "0.83", "0.79"],
      ["Model A", "0.92", "0.87"],
      ["Model B", "0.89", "0.91"],
    ],
    precision: "2",
    align: "Center",
    style: "booktabs",
    rank: "Higher",
    merges: [],
  },
  help: "Edit cells or paste a range. Focus a cell to delete its row or column or merge with a neighbour. Merging keeps the first value. Changing dimensions clears merges. CSV and Markdown flatten spans. Use multirow for vertical spans.",
  Input(e) {
    const { d, u } = e,
      a: string[][] = d.a,
      i = d.i || 0,
      j = d.j || 0;
    function replace(b: string[][]) {
      check(
        b.length &&
          b.length <= 500 &&
          b[0].length &&
          b[0].length <= 40 &&
          b.every((r) => r.length === b[0].length),
        "Use a rectangular table up to 500 × 40.",
      );
      u({ a: b, i: 0, j: 0, merges: [] });
    }
    return (
      <>
        <Upload
          e={e}
          accept=".csv,.tsv,.xlsx"
          on={async (f) => replace(await importGrid(f))}
        />
        <div className="overflow-auto max-h-96">
          <table>
            <tbody>
              {a.map((row, x) => (
                <tr key={x}>
                  {row.map((v, y) => (
                    <td key={y}>
                      <input
                        aria-label={`Row ${x + 1} column ${y + 1}`}
                        value={v}
                        onFocus={() => u({ i: x, j: y })}
                        onPaste={(ev) => {
                          let s = ev.clipboardData.getData("text");
                          if (/[\n\t]/.test(s)) {
                            ev.preventDefault();
                            e.run(async () => replace(parseGrid(s)));
                          }
                        }}
                        onChange={(ev) =>
                          u({
                            a: a.map((r, h) =>
                              x === h
                                ? r.map((w, k) =>
                                    y === k ? ev.target.value : w,
                                  )
                                : r,
                            ),
                          })
                        }
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            "+ Row",
            "+ Column",
            "− Row",
            "− Column",
            "Merge right",
            "Merge down",
            "Unmerge all",
          ].map((name, n) => (
            <Button
              key={n}
              disabled={
                (n === 2 && a.length === 1) ||
                (n === 3 && a[0].length === 1) ||
                (n === 4 && j === a[0].length - 1) ||
                (n === 5 && i === a.length - 1)
              }
              onClick={() =>
                e.run(async () => {
                  if (n < 4)
                    replace(
                      [
                        () => [...a, a[0].map(() => "")],
                        () => a.map((r) => [...r, ""]),
                        () => a.filter((_, x) => x !== i),
                        () => a.map((r) => r.filter((_, y) => j !== y)),
                      ][n](),
                    );
                  else {
                    const k = i + "," + j,
                      l = i + +(n === 5) + "," + (j + +(n === 4));
                    check(
                      n === 6 ||
                        (!d.merges.flat().includes(k) &&
                          !d.merges.flat().includes(l)),
                      "Unmerge overlapping cells first.",
                    );
                    u({
                      merges:
                        n === 6
                          ? []
                          : [...d.merges, [k, l, n === 4 ? "h" : "v"]],
                    });
                  }
                })
              }
            >
              {name}
            </Button>
          ))}
        </div>
        {fields(e, {
          style: ["Style", "booktabs", "IEEE", "ACM"],
          rank: ["Better values", "Higher", "Lower", "Off"],
          precision: ["Decimal places", "0", "1", "2", "3", "4", "5", "6"],
          align: ["Alignment", "Center", "Left", "Right"],
        })}
      </>
    );
  },
  result(d) {
    const a: string[][] = d.a,
      align = d.align.toLowerCase(),
      ranks = a[0].map((_, j) =>
        Array.from(
          new Set(
            a
              .slice(1)
              .map((r) => r[j])
              .filter((x) => x.trim() && isFinite(+x))
              .map(Number),
          ),
        ).sort((a, b) => (d.rank === "Higher" ? b - a : a - b)),
      );
    const b = a.map((row, i) =>
      row.map((s, j) => {
        const k = i + "," + j,
          m = d.merges.find((x: string[]) => x[0] === k)?.[2],
          skip = d.merges.find((x: string[]) => x[1] === k)?.[2],
          num = i && s.trim() && isFinite(+s) && !/^0[0-9]/.test(s),
          v = skip ? "" : num ? (+s).toFixed(+d.precision) : s,
          rank = num && d.rank !== "Off" ? ranks[j].indexOf(+s) : -1;
        let t = tex(v);
        if (rank === 0) t = "\\textbf{" + t + "}";
        if (rank === 1) t = "\\underline{" + t + "}";
        if (m)
          t =
            (m === "h"
              ? "\\multicolumn{2}{" + align[0] + "}"
              : "\\multirow{2}{*}") +
            "{" +
            t +
            "}";
        return { m, skip, v, t, rank };
      }),
    );
    const ieee = d.style === "IEEE",
      rule = ieee ? "\\hline" : "\\midrule";
    const latex = [
      "\\begin{table}" + (ieee ? "[!t]" : ""),
      "\\centering",
      d.style === "ACM" ? "\\small" : "",
      "\\begin{tabular}{" + align[0].repeat(a[0].length) + "}",
      ieee ? rule : "\\toprule",
      ...b.map(
        (r, i) =>
          r
            .filter((c) => c.skip !== "h")
            .map((c) => c.t)
            .join(" & ") +
          " " +
          String.fromCharCode(92).repeat(2) +
          (i === 0 ? "\n" + rule : ""),
      ),
      ieee ? rule : "\\bottomrule",
      "\\end{tabular}",
      "\\end{table}",
    ].join("\n");
    const html =
      '<table style="text-align:' +
      align +
      '">' +
      b
        .map(
          (r) =>
            "<tr>" +
            r
              .filter((c) => !c.skip)
              .map(
                (c) =>
                  "<td" +
                  (c.m ? (c.m === "h" ? ' colspan="2"' : ' rowspan="2"') : "") +
                  ' style="font-weight:' +
                  (c.rank === 0 ? "bold" : "normal") +
                  ";text-decoration:" +
                  (c.rank === 1 ? "underline" : "none") +
                  '">' +
                  c.v.replaceAll("&", "&amp;").replaceAll("<", "&lt;") +
                  "</td>",
              )
              .join("") +
            "</tr>",
        )
        .join("") +
      "</table>";
    return {
      text: latex,
      preview: (
        <>
          <div
            className="overflow-auto"
            dangerouslySetInnerHTML={{ __html: html }}
          />
          <pre>{latex}</pre>
        </>
      ),
      files: {
        HTML: html,
        CSV: Papa.unparse(
          b.map((r) => r.map((c) => c.v)),
          { escapeFormulae: true },
        ),
        Markdown: b
          .map(
            (r, i) =>
              "| " +
              r.map((c) => c.v.replaceAll("|", "\\|")).join(" | ") +
              " |" +
              (!i ? "\n|" + r.map(() => "---|").join("") : ""),
          )
          .join("\n"),
      },
    };
  },
} satisfies Spec;
