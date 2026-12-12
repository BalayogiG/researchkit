import { mathjax } from "mathjax-full/js/mathjax.js";
import { TeX } from "mathjax-full/js/input/tex.js";
import { SVG } from "mathjax-full/js/output/svg.js";
import { liteAdaptor } from "mathjax-full/js/adaptors/liteAdaptor.js";
import { RegisterHTMLHandler } from "mathjax-full/js/handlers/html.js";
import { SerializedMmlVisitor } from "mathjax-full/js/core/MmlTree/SerializedMmlVisitor.js";
import { Spec, fields, check } from "../ui/base";
import { Button } from "../ui/button";
const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
export default {
  example: { tex: "x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}" },
  help: "Type LaTeX or insert a template. SVG and PNG use black ink on white.",
  Input: (e) => (
    <>
      <div className="flex gap-2 flex-wrap">
        {Object.entries({
          "√": "sqrt{x}",
          "a/b": "frac{a}{b}",
          Σ: "sum_{i=1}^{n}",
          "∫": "int_0^1",
          "∞": "infty",
          π: "pi",
          α: "alpha",
          β: "beta",
          "±": "pm",
        }).map(([k, v]) => (
          <Button
            key={k}
            onClick={() => e.u({ tex: e.d.tex + " \\" + v + " " })}
          >
            {k}
          </Button>
        ))}
      </div>
      {fields(e, { tex: "~LaTeX" })}
    </>
  ),
  result(d) {
    check(
      d.tex.trim() && d.tex.length <= 2500,
      "Enter up to 2,500 characters.",
    );
    const doc = mathjax.document("", {
      InputJax: new TeX({ maxBuffer: 5000 }),
      OutputJax: new SVG({ fontCache: "none" }),
    });
    const svg = adaptor
      .innerHTML(doc.convert(d.tex))
      .replaceAll("currentColor", "black");
    check(!svg.includes("merror"), "Check LaTeX syntax.");
    const MathML = new SerializedMmlVisitor().visitTree(
      doc.convert(d.tex, { end: 20 }) as any,
    );
    const src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    return {
      text: d.tex,
      files: { SVG: svg, MathML },
      preview: (
        <div className="bg-white p-5 overflow-auto">
          <img src={src} alt={d.tex} />
        </div>
      ),
      download: async (f) => {
        if (f !== "PNG")
          return new Blob([
            f === "SVG" ? svg : f === "MathML" ? MathML : d.tex,
          ]);
        const im = new Image();
        im.src = src;
        await im.decode();
        const c = document.createElement("canvas");
        c.width = im.width * 4;
        c.height = im.height * 4;
        const g = c.getContext("2d")!;
        g.fillStyle = "white";
        g.fillRect(0, 0, c.width, c.height);
        g.drawImage(im, 0, 0, c.width, c.height);
        return new Promise<Blob>((res, rej) =>
          c.toBlob((b) => (b ? res(b) : rej(Error("Image too large")))),
        );
      },
    };
  },
} satisfies Spec;
