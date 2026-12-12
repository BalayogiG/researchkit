import { analysis } from "./stats";
import { fields } from "../ui/base";
export default analysis(
  {
    mode: "Proportion",
    confidence: "95",
    margin: "5",
    population: "",
    p: "0.5",
    effect: "0.5",
    power: "80",
  },
  "Estimate a survey sample or plan a two-group comparison. All calculations use normal approximations.",
  (e) => (
    <>
      {fields(e, {
        mode: ["Design", "Proportion", "Two means"],
        confidence: "Confidence (%)",
      })}
      {fields(
        e,
        e.d.mode === "Proportion"
          ? {
              p: "Expected proportion (0–1)",
              margin: "Margin (percentage points)",
              population: "Population (optional)",
            }
          : { effect: "Standardized difference d", power: "Power (%)" },
      )}
    </>
  ),
);
