import { Spec, fields, check } from "../ui/base";
export default {
  example: { mode: "Matrix", data: "50,5\n10,35", labels: "0,1,1,0\n0,1,0,0" },
  help: "Rows are actual classes, columns predicted. The last class is positive for binary data. Undefined ratios are marked N/A.",
  Input: (e) =>
    fields(e, {
      mode: ["Input", "Matrix", "Labels"],
      ...(e.d.mode === "Matrix"
        ? { data: "~Square confusion matrix" }
        : { labels: "~Actual then predicted labels (two CSV lines)" }),
    }),
  result(d) {
    const parse = (s: string) =>
      s
        .trim()
        .split("\n")
        .map((r) => r.trim().split(/[,\s]+/));
    let m = parse(d.data).map((r) => r.map((x) => (x ? Number(x) : NaN))),
      names = m.map((_, i) => String(i));
    if (d.mode === "Labels") {
      const rows = parse(d.labels),
        [a, b] = rows;
      check(
        rows.length === 2 && a.length === b.length,
        "Enter two equal-length rows.",
      );
      names = Array.from(new Set(rows.flat())).sort();
      check(names.length <= 100, "Maximum 100 classes");
      m = names.map(() => names.map(() => 0));
      a.forEach((v, i) => m[names.indexOf(v)][names.indexOf(b[i])]++);
    }
    check(
      m.length >= 2 &&
        m.length <= 100 &&
        m.every(
          (r) =>
            r.length === m.length &&
            r.every((n) => Number.isSafeInteger(n) && n >= 0),
        ),
      "Use a square matrix with 2–100 classes and nonnegative counts.",
    );
    const sum = (a: number[]) => a.reduce((s, n) => s + n, 0),
      N = sum(m.flat()),
      actual = m.map(sum),
      pred = m.map((_, i) => sum(m.map((r) => r[i]))),
      tp = m.map((r, i) => r[i]),
      c = sum(tp),
      dot = (a: number[], b: number[]) => sum(a.map((x, i) => x * b[i]));
    check(N > 0 && Number.isSafeInteger(N), "Check total count.");
    const scores = (t: number, a: number, p: number, n: number) => [
      t / p,
      t / a,
      (n - a - p + t) / (n - a),
      (2 * t) / (p + a),
    ];
    const rows = tp.map((t, i) => scores(t, actual[i], pred[i], N)),
      fmt = (x: number) => (isFinite(x) ? x.toFixed(4) : "N/A"),
      line = (k: string, a: number[]) => k + "  " + a.map(fmt).join("  "),
      avg = (weights: number[]) =>
        rows[0].map(
          (_, j) =>
            sum(rows.map((r, i) => (weights[i] ? r[j] * weights[i] : 0))) /
            sum(weights),
        ),
      macro = avg(tp.map(() => 1));
    return {
      text: `Accuracy = ΣTP/N  ${fmt(c / N)}
Balanced accuracy = macro recall  ${fmt(macro[1])}
MCC = (NΣTP − a·p)/√((N²−p·p)(N²−a·a))  ${fmt((N * c - dot(actual, pred)) / Math.sqrt((N * N - dot(pred, pred)) * (N * N - dot(actual, actual))))}

Class   Precision  Recall  Specificity  F1
${rows.map((r, i) => line(names[i], r)).join("\n")}
${line("Macro", macro)}
${line("Micro", scores(c, N, N, N * m.length))}
${line("Weighted", avg(actual))}

a = actual totals, p = predicted totals
Precision = TP/p
Recall = TP/a
Specificity = TN/(N−a)
F1 = 2TP/(a+p)
Macro averages classes equally. Micro pools counts. Weighted uses actual support.`,
    };
  },
} satisfies Spec;
