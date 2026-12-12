import { Spec, Upload, fields, check } from "../ui/base";
export const dataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
export default {
  example: {
    images: [
      (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/samples/Line.png",
      (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/samples/Bar.png",
    ],
    cols: "2",
    gap: "25",
    align: "Center",
    captions: "Time course\nGrouped response",
    size: "1200",
  },
  volatile: true,
  help: "Select PNG or JPEG images together in panel order. Each square cell preserves the image aspect ratio. Set pixel size for the intended print dimensions.",
  Input: (e) => (
    <>
      <Upload
        multiple
        accept=".jpg,.jpeg,.png"
        e={e}
        on={async (_, files) => {
          check(files.length <= 16, "Use up to 16 panels.");
          let pixels = 0;
          const images = [];
          for (const f of files) {
            check(
              ["image/png", "image/jpeg"].includes(f.type),
              "Use PNG or JPEG",
            );
            const b = await createImageBitmap(f);
            pixels += b.width * b.height;
            b.close();
            check(
              pixels < 40000000,
              "Reduce total source dimensions to 40 MP.",
            );
            images.push(await dataUrl(f));
          }
          e.u({ images, captions: files.map((f) => f.name).join("\n") });
        }}
      />
      {fields(e, {
        cols: ["Columns", "1", "2", "3", "4"],
        size: "Cell width (px)",
        gap: "Spacing (px)",
        align: ["Alignment", "Center", "Top", "Bottom"],
        captions: "~Captions, one per image",
      })}
    </>
  ),
  result(d) {
    const s = +d.size,
      g = +d.gap,
      n = +d.cols,
      w = n * (s + g) + g,
      h = Math.ceil(d.images.length / n) * (s * 1.12 + g) + g;
    check(
      s >= 160 &&
        s <= 4000 &&
        g >= 0 &&
        g <= 500 &&
        w * h < 40000000 &&
        h < 16000,
      "Use 160–4000 px cells, 0–500 px spacing and a canvas below 40 MP.",
    );
    const align = { Center: ".5", Top: "0", Bottom: "1" }[d.align];
    const labels = d.images.map(
      (_: string, i: number) =>
        "(" +
        String.fromCharCode(i + 97) +
        ") " +
        (d.captions.split("\n")[i] || ""),
    );
    return {
      text: labels.join("\n"),
      preview: (
        <div
          style={{
            display: "grid",
            background: "white",
            color: "black",
            gridTemplateColumns: "repeat(" + n + ",1fr)",
            padding: (g / w) * 100 + "%",
            gap: (g / w) * 100 + "%",
            fontSize: 12,
          }}
        >
          {d.images.map((url: string, i: number) => (
            <div key={i}>
              <img
                src={url}
                alt={labels[i]}
                style={{
                  width: "100%",
                  aspectRatio: 1,
                  objectFit: "contain",
                  objectPosition: "center " + d.align.toLowerCase(),
                }}
              />
              {labels[i]}
            </div>
          ))}
        </div>
      ),
      download: async () => {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d")!;
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "black";
        ctx.font = s * 0.047 + "px sans-serif";
        for (let i = 0; i < d.images.length; i++) {
          const im = new Image();
          im.src = d.images[i];
          await im.decode();
          const scale = s / Math.max(im.width, im.height),
            x = g + (i % n) * (s + g),
            y = g + Math.floor(i / n) * (s * 1.12 + g);
          ctx.drawImage(
            im,
            x + (s - im.width * scale) / 2,
            y + (s - im.height * scale) * Number(align),
            im.width * scale,
            im.height * scale,
          );
          ctx.fillText(labels[i], x, y + s * 1.08, s);
        }
        return new Promise<Blob>((resolve, reject) =>
          c.toBlob((b) => (b ? resolve(b) : reject(Error("Canvas too large")))),
        );
      },
    };
  },
} satisfies Spec;
