# ResearchKit API

See /docs for FastAPI's HTTP explorer and /openapi.json for the generated transport schema. These endpoints accept JSON objects with string values. Send Content-Length and Content-Type application/json. The server processes requests in memory. Do not include unrelated fields. Reproduction scripts embed the request data.

## POST /api/figure

```sh
curl -f http://127.0.0.1:8000/api/figure -H 'Content-Type: application/json' \
  -d '{"csv":"Time,A,B\n1,3,5\n2,4,7","format":"SVG","kind":"Line","width":"3.5","height":"3","dpi":"300","x":"Time","y":"Value","font":"sans-serif","legend":"Show","palette":"Okabe-Ito","error":"None"}' -o figure.svg
```

- format accepts SVG, PNG, TIFF, PDF, Preview or Python. The response body contains raw bytes, base64 PNG text for Preview, or Python source that saves figure.png.
- kind accepts Line, Scatter, Bar, Box, Violin, Histogram, Heatmap or Confusion matrix. Use a header followed by complete numeric rows. For the first three, column one is numeric X and the others are Y series. Error mode uses X,Y,error. Confidence bounds mode uses X,Y,lower,upper. None uses all series. Other chart types require None. Confusion matrices have square nonnegative integer counts with matching axes.
- Choose Okabe-Ito, Viridis or Plasma for palette. Set font to sans-serif, serif or monospace, legend to Show or Hide and x and y to labels.
- Width and height are 1–10 inches. Use dpi of 300, 600 or 1200. Preview uses 110. The size check caps width × height × dpi² at 42 million. CSV length is limited to 500,000 characters, 50,000 cells and 100 columns. Bar and confusion plots have tighter limits.

## POST /api/analysis

```sh
curl -f http://127.0.0.1:8000/api/analysis -H 'Content-Type: application/json' \
  -d '{"test":"Welch t","csv":"1,2\n2,4\n3,5\n4,8\n6,9"}'

curl -f http://127.0.0.1:8000/api/analysis -H 'Content-Type: application/json' \
  -d '{"mode":"Proportion","confidence":"95","p":"0.5","population":"","margin":"5"}'

curl -f http://127.0.0.1:8000/api/analysis -H 'Content-Type: application/json' \
  -d '{"mode":"Two means","confidence":"95","effect":"0.5","power":"80"}'
```

The response contains text and code strings. Run downloaded Python with the pinned environment. The survey example returns 385 and the two-means example returns 63 per group. Inputs use percentages except for the expected proportion and standardized effect.

For a dataset omit mode. Use Descriptive, Welch t, Paired t, ANOVA, Chi-square, Mann–Whitney, Pearson or Spearman as test. Numeric CSV has no header. Limits are 600,000 characters, 100,000 cells and 2–50 columns. Welch, paired, rank and correlation tests use two columns. Use independent groups for one-way ANOVA. Pearson uses a Fisher confidence interval. Chi-square uses no continuity correction. Mann–Whitney uses an asymptotic p-value. Continuous tests with alternatives use two-sided defaults. No missing-value imputation or automatic conclusions.

## Failure responses

HTTP 413 indicates absent or oversized content length (1,000,000 bytes). HTTP 422 indicates invalid fields, data or a computation that cannot return a finite result. Inspect detail when present. HTTP 429 indicates the process-wide limit of 90 API requests in a rolling minute. Wait before retrying.
