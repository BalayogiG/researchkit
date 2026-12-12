import { Spec, fields, Upload, api, check } from "../ui/base";
import { Button } from "../ui/button";
export default {
  example: {
    csv: "Time,Control,Treatment\n1,3,4\n2,5,7\n3,4,9\n4,6,11",
    kind: "Line",
    x: "Time",
    y: "Response",
    font: "sans-serif",
    palette: "Okabe-Ito",
    legend: "Show",
    width: "3.5",
    height: "3",
    dpi: "300",
    error: "None",
  },
  help:
    (process.env.NEXT_PUBLIC_BASE_PATH
      ? "Plots run locally. "
      : "Generate sends numeric CSV to this server. ") +
    "Use X then series for line, scatter and bar. Error mode uses X, Y, then symmetric error or lower and upper confidence bounds. Other plots use all columns.",
  Input(e) {
    return (
      <>
        <Upload
          e={e}
          accept=".csv"
          on={async (f) => e.u({ csv: await f.text(), image: "" })}
        />
        {fields(
          { ...e, u: (p) => e.u({ ...p, image: "" }) },
          {
            csv: "~CSV with headers",
            kind: [
              "Chart",
              "Line",
              "Scatter",
              "Bar",
              "Box",
              "Histogram",
              "Heatmap",
              "Violin",
              "Confusion matrix",
            ],
            error: ["Intervals", "None", "Error", "Confidence bounds"],
            x: "X label",
            y: "Y label",
            legend: ["Legend", "Show", "Hide"],
            font: ["Font", "sans-serif", "serif", "monospace"],
            palette: ["Palette", "Okabe-Ito", "Viridis", "Plasma"],
            width: "Width in inches (3.5 single / 7 double)",
            height: "Height in inches",
            dpi: ["Raster DPI", "300", "600", "1200"],
          },
        )}
        <Button
          variant="default"
          onClick={() =>
            e.run(async () => {
              const { image, ...data } = e.d;
              e.u({
                image:
                  "data:image/png;base64," +
                  (await (
                    await api("figure", { ...data, format: "Preview" })
                  ).text()),
              });
            })
          }
        >
          Generate figure
        </Button>
      </>
    );
  },
  result({ image, ...data }) {
    check(image, "Generate a figure to preview and export.");
    return {
      text: data.csv,
      preview: <img alt={data.kind + " chart"} src={image} />,
      download: async (format) =>
        (await api("figure", { ...data, format })).blob(),
    };
  },
} satisfies Spec;
