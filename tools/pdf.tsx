import { Spec, fields, Upload, check, Data } from "../ui/base";
import { Button } from "../ui/button";
import { PDFDocument } from "pdf-lib";
async function open(bytes: Uint8Array) {
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc =
    (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/pdf.worker.min.mjs";
  return pdf.getDocument({
    data: bytes,
    isEvalSupported: false,
    stopAtErrors: true,
    maxImageSize: 24000000,
  } as any).promise;
}
async function inspect(bytes: Uint8Array) {
  const doc = await open(bytes);
  try {
    check(doc.numPages <= 25, "Use up to 25 pages.");
    let total = 0;
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i),
        viewport = page.getViewport({ scale: 2 }),
        canvas = document.createElement("canvas");
      total += viewport.width * viewport.height;
      check(
        total < 55000000 && Math.max(viewport.width, viewport.height) < 10000,
        "Reduce page size or count (55 MP total).",
      );
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvas, viewport }).promise;
      const lines = (await page.getTextContent()).items.flatMap((item) =>
        "str" in item &&
        /@|university|orcid|institute|author|laboratory|department|funding|acknowledg/i.test(
          item.str,
        )
          ? [item.str]
          : [],
      );
      pages.push({
        url: canvas.toDataURL(),
        lines,
        w: canvas.width,
        h: canvas.height,
      });
      canvas.width = 0;
      page.cleanup();
    }
    return {
      pages,
      meta: JSON.stringify((await doc.getMetadata()).info, null, 2),
      boxes: "",
      page: "1",
    };
  } finally {
    await doc.loadingTask.destroy();
  }
}
function boxes(d: Data) {
  return d.boxes.trim()
    ? d.boxes
        .trim()
        .split("\n")
        .map((s: string) => {
          const a = s.split(",").map(Number),
            [p, x, y, w, h] = a;
          check(
            a.length === 5 &&
              Number.isInteger(p) &&
              p >= 1 &&
              p <= d.pages.length &&
              x >= 0 &&
              y >= 0 &&
              w > 0 &&
              h > 0 &&
              x + w <= 100 &&
              y + h <= 100,
            "Use page,x,y,width,height with bounds inside 0–100%.",
          );
          return a;
        })
    : [];
}
export default {
  example: { pages: [], meta: "", page: "1", boxes: "" },
  volatile: true,
  help: "Local image-only PDF at 144 DPI. This removes metadata and searchable text, including accessibility tags. Draw rectangles over identifiers and check every page visually. Detection can miss names and scanned text. Double-blind compliance is not guaranteed.",
  Input(e) {
    const { d, u, run } = e,
      p = d.pages[+d.page - 1];
    let start: number[] = [];
    return (
      <>
        <Upload
          e={e}
          accept=".pdf"
          on={async (f) =>
            u(await inspect(new Uint8Array(await f.arrayBuffer())))
          }
        />
        <Button
          onClick={() =>
            run(async () => {
              const doc = await PDFDocument.create();
              doc.setAuthor("Example author");
              doc
                .addPage([400, 320])
                .drawText("author@example.org", { x: 28, y: 225, size: 18 });
              u(await inspect(await doc.save()));
            })
          }
        >
          Load example PDF
        </Button>
        {p && (
          <>
            {fields(e, {
              page: [
                "Page",
                ...d.pages.map((_: any, i: number) => String(i + 1)),
              ],
            })}
            <img
              alt="Drag to cover identifying content"
              draggable={false}
              className="touch-none cursor-crosshair border w-full"
              src={p.url}
              onPointerDown={(ev) => {
                ev.currentTarget.setPointerCapture(ev.pointerId);
                start = [ev.clientX, ev.clientY];
              }}
              onPointerUp={(ev) => {
                if (!start.length) return;
                const b = ev.currentTarget.getBoundingClientRect(),
                  x = Math.max(
                    0,
                    Math.floor(
                      ((Math.min(start[0], ev.clientX) - b.left) / b.width) *
                        100,
                    ),
                  ),
                  y = Math.max(
                    0,
                    Math.floor(
                      ((Math.min(start[1], ev.clientY) - b.top) / b.height) *
                        100,
                    ),
                  ),
                  w =
                    Math.min(
                      100,
                      Math.ceil(
                        ((Math.max(start[0], ev.clientX) - b.left) / b.width) *
                          100,
                      ),
                    ) - x,
                  h =
                    Math.min(
                      100,
                      Math.ceil(
                        ((Math.max(start[1], ev.clientY) - b.top) / b.height) *
                          100,
                      ),
                    ) - y;
                if (w * h > 0)
                  u({
                    boxes: (
                      d.boxes +
                      "\n" +
                      [d.page, x, y, w, h].join(",")
                    ).trim(),
                  });
              }}
            />
            {fields(e, {
              boxes: "~Redactions from top left (page,x%,y%,width%,height%)",
            })}
            <p>Possible identifiers on this page</p>
            <pre>{p.lines.join("\n") || "None detected"}</pre>
            <details>
              <summary>Original metadata</summary>
              <pre>{d.meta}</pre>
            </details>
          </>
        )}
      </>
    );
  },
  result(d) {
    check(d.pages.length, "Load a PDF or the example to inspect it.");
    const marks: number[][] = boxes(d);
    return {
      text: d.pages.length + " pages, " + marks.length + " redactions",
      preview: (
        <div className="relative">
          <img
            alt="Redaction preview"
            className="w-full"
            src={d.pages[+d.page - 1].url}
          />
          {marks
            .filter(([p]) => p === +d.page)
            .map(([, x, y, w, h], i) => (
              <div
                key={i}
                style={{
                  position: "absolute",
                  background: "black",
                  left: x + "%",
                  top: y + "%",
                  width: w + "%",
                  height: h + "%",
                }}
              />
            ))}
        </div>
      ),
      download: async () => {
        const out = await PDFDocument.create({ updateMetadata: false });
        for (const [i, page] of d.pages.entries()) {
          const c = document.createElement("canvas");
          c.width = page.w;
          c.height = page.h;
          const ctx = c.getContext("2d")!,
            img = new Image();
          img.src = page.url;
          await img.decode();
          ctx.drawImage(img, 0, 0);
          for (const [p, x, y, w, h] of marks)
            if (p === i + 1)
              ctx.fillRect(
                Math.floor((x * c.width) / 100),
                Math.floor((y * c.height) / 100),
                Math.ceil((w * c.width) / 100) + 1,
                Math.ceil((h * c.height) / 100) + 1,
              );
          const png = await out.embedPng(c.toDataURL());
          out
            .addPage([c.width / 2, c.height / 2])
            .drawImage(png, { width: c.width / 2, height: c.height / 2 });
          c.width = 0;
        }
        const bytes = await out.save(),
          verify = await open(bytes.slice());
        try {
          for (let i = 1; i <= verify.numPages; i++)
            check(
              !(await (await verify.getPage(i)).getTextContent()).items.length,
              "Verification failed.",
            );
        } finally {
          await verify.loadingTask.destroy();
        }
        return new Blob([bytes.slice()], { type: "application/pdf" });
      },
    };
  },
} satisfies Spec;
