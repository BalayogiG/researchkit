import { Spec, fields, api, Upload, check, Editor } from "../ui/base";
import { Button } from "../ui/button";
export function analysis(
  example: Record<string, string>,
  help: string,
  inputs: (e: Editor) => React.ReactNode,
): Spec {
  return {
    example,
    help,
    Input(e) {
      const { response, ...data } = e.d;
      return (
        <>
          {inputs({ ...e, u: (p) => e.u({ ...p, response: null }) })}
          <Button
            variant="default"
            onClick={() =>
              e.run(async () =>
                e.u({ response: await (await api("analysis", data)).json() }),
              )
            }
          >
            {process.env.NEXT_PUBLIC_BASE_PATH
              ? "Calculate locally"
              : "Calculate on server"}
          </Button>
        </>
      );
    },
    result({ response }) {
      check(response, "Review your inputs and calculate.");
      return { text: response.text, files: { Python: response.code } };
    },
  };
}
export default analysis(
  { test: "Welch t", csv: "1,2\n2,4\n3,5\n4,8\n6,9" },
  "Use one column per group without headers, paired rows for correlations and paired tests, or a contingency table for chi-square. Check assumptions before interpreting p-values.",
  (e) => (
    <>
      <Upload
        accept=".csv"
        e={e}
        on={async (f) => e.u({ csv: await f.text() })}
      />
      {fields(e, {
        test: [
          "Analysis",
          "Descriptive",
          "Welch t",
          "Paired t",
          "ANOVA",
          "Chi-square",
          "Mann–Whitney",
          "Pearson",
          "Spearman",
        ],
        csv: "~Numeric CSV",
      })}
    </>
  ),
);
