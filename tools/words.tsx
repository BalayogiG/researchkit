import { Spec, fields, check } from "../ui/base";
export default {
  example: {
    text: "The analysis compares three models. Results are reported below.\n\nFigure 1. Test accuracy\n\nReferences\n[1] Example",
    limit: "250",
    refs: "Exclude",
    captions: "Include",
    math: "Include",
  },
  help: "Counts Unicode words at 200 words per minute. Exclusions use section headings, caption lines and delimited LaTeX.",
  Input: (e) =>
    fields(e, {
      text: "~Manuscript",
      limit: "Word limit",
      refs: ["References", "Exclude", "Include"],
      captions: ["Captions", "Include", "Exclude"],
      math: ["Equations", "Include", "Exclude"],
    }),
  result(d) {
    let s: string = d.text;
    if (d.refs === "Exclude")
      s = s.replace(/^\s*(references|bibliography)\s*$[^]*/im, "");
    if (d.captions === "Exclude")
      s = s.replace(/^(fig(?:ure)?\.?|table)\s+\d.*$/gim, "");
    if (d.math === "Exclude")
      s = s.replace(/\$\$[^]*?\$\$|\$[^$]*\$|\\\[[^]*?\\\]/g, " ");
    s = s.trim();
    check(
      s && Number.isInteger(+d.limit) && +d.limit > 0,
      "Enter text and a positive integer limit.",
    );
    const n = s.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length || 0;
    return {
      text: `Words  ${n} / ${d.limit}\n${Math.abs(d.limit - n)} ${n > d.limit ? "over limit" : "remaining"}\nCharacters  ${[...s].length}\nSentences  ${s.split(/[.!?]+(?:\s|$)/).filter((x) => x.trim()).length}\nParagraphs  ${s.split(/\n\s*\n/).length}\nReading time  ${Math.ceil(n / 200)} min`,
    };
  },
} satisfies Spec;
