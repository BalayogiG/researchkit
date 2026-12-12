# Utility guide

| Route | How to use it | Outputs and limits |
| --- | --- | --- |
| /table/ | Import [CSV](../public/samples/figure.csv), TSV or the first XLSX sheet. Pasting a range replaces the grid. Select a cell before deleting a row or column. | LaTeX, HTML, CSV and Markdown. Adjacent horizontal or vertical pairs can merge. Dimension edits clear merges. CSV and Markdown flatten spans. Include booktabs or multirow packages as applicable. Check venue templates before submission. |
| /figure/ | Use the [plot dataset](../public/samples/figure.csv). Choose one of eight charts, then Generate. Error bars use supplied magnitudes or confidence bounds. | SVG, PDF, PNG, TIFF or Python. Use 3.5 or 7 inches for common column widths. Choose 300, 600 or 1200 DPI within the 42 MP limit. |
| /rebuttal/ | Add one entry per reviewer comment. Use identical reviewer names to group entries. | Markdown, DOCX or Print / PDF. The letter includes review status. |
| /citation/ | Look up a DOI, DOI URL or ISBN, or fill in metadata. Other URLs require manual title and author entry. | APA, MLA, IEEE, Chicago author-date and Cite Them Right Harvard in plain text, plus BibTeX and RIS. Verify corporate authors and imported names. |
| /doi/ | Load a Crossref DOI. Follow the resolver link or an open-access link when returned by OpenAlex. | Shares citation editing and exports. A missing link does not establish that a publication is closed. |
| /bib/ | Paste or load plain BibTeX entries. Review duplicates and missing fields before replacing your bibliography. | Sorted fields and normalized keys. Update manuscript citation keys separately. Macro concatenation and special directives are unsupported. |
| /words/ | Paste text and select exclusions. | Plain text counts. Sentences, captions, equations and reading time use heuristics that may differ from publisher rules. |
| /equation/ | Type TeX or insert templates with the symbol buttons. | MathJax preview, TeX, MathML, SVG and PNG. Does not run a full TeX distribution. |
| /metric/ | Supply a square count matrix or two equal-length label lists. Rows are actual classes. Label lists are sorted lexically. | Class metrics, macro, pooled micro, support-weighted scores and multiclass MCC. Undefined values propagate to affected averages. |
| /stats/ | Import [numeric groups](../public/samples/groups.csv) without headers. Use complete equal-length columns. Paired tests and correlations pair by row. Chi-square expects counts. | Report and Python source. Read assumptions. The tool does not select a test, adjust for multiple testing or draw conclusions. |
| /sample/ | Choose a population proportion or comparison of independent means. | Report and Python source. Two-sided normal approximations. Plan separately for clustering, attrition and nonresponse. |
| /panel/ | Select images together in panel order and adjust captions and spacing. | PNG up to 40 MP. Inspect cropping, caption length and effective DPI at the final publication size. Copy returns captions. |
| /pdf/ | Inspect metadata and potential identifiers, draw boxes or type percentage coordinates. Review every page before exporting. | Rebuilt image-only PDF. Copy returns a summary. See the cautions below. |
| /journal/ | Record dates and projects. Filter by project substring and group by week or month. | Markdown, DOCX or Print / PDF. Summaries collect entries and counts by period. |
| /tracker/ | Add submissions, change stages, record revision deadlines. | Text report and ICS all-day events for entries with deadlines. History is editable. |

Print / PDF uses the browser print dialog. Select Save as PDF and disable browser headers and footers. For binary formats Copy provides the underlying text, data or summary. Use Export for the file itself.

## PDF limitations

The anonymizer renders pages at 144 DPI, paints over the selected rectangles, embeds the resulting pixels in a new document and checks every output page with PDF.js for extractable text. Original annotations, signatures, selectable text, links and accessibility structures are lost. Inputs are limited to 10 MB, 25 pages and 55 MP total. Review the output for rendering errors. Detection uses text patterns and can miss names, scans, affiliations and indirect clues. OCR can read any visible text. Inspect the filename, citations, figures and supplementary materials separately. Automated processing cannot guarantee double-blind compliance.
