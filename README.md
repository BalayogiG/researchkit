# ResearchKit

**Small Tools. Better Research.**

[Open ResearchKit](https://balayogig.github.io/researchkit/) · [Tool guide](docs/TOOLS.md) · [Run locally](#run-locally) · [Contribute](CONTRIBUTING.md)

ResearchKit brings 15 everyday research tools into one searchable workspace. Turn a spreadsheet into a LaTeX table, plot a dataset, check a statistical result, or work through reviewer comments. No account required.

## Explore the tools

| Writing & publishing | Tables & figures | Math & statistics | Research documents |
| --- | --- | --- | --- |
| [Citation Generator](https://balayogig.github.io/researchkit/citation/) | [LaTeX Table Builder](https://balayogig.github.io/researchkit/table/) | [Equation Editor](https://balayogig.github.io/researchkit/equation/) | [DOI Resolver](https://balayogig.github.io/researchkit/doi/) |
| [BibTeX Cleaner](https://balayogig.github.io/researchkit/bib/) | [Scientific Figure Generator](https://balayogig.github.io/researchkit/figure/) | [Statistical Test Assistant](https://balayogig.github.io/researchkit/stats/) | [PDF Anonymizer](https://balayogig.github.io/researchkit/pdf/) |
| [Academic Word Counter](https://balayogig.github.io/researchkit/words/) | [Image Panel Builder](https://balayogig.github.io/researchkit/panel/) | [Sample Size Calculator](https://balayogig.github.io/researchkit/sample/) | [Research Journal](https://balayogig.github.io/researchkit/journal/) |
| [Rebuttal Builder](https://balayogig.github.io/researchkit/rebuttal/) | | [Metric Calculator](https://balayogig.github.io/researchkit/metric/) | [Manuscript Tracker](https://balayogig.github.io/researchkit/tracker/) |

Try the [sample figure data](public/samples/figure.csv) or [two-group dataset](public/samples/groups.csv). The figure and statistics tools can export the Python code behind your results.

Press **/** to search. Star a tool to save it to Favourites. Install the app from your browser menu for offline access after the first visit.

## Privacy and offline use

- **GitHub Pages** runs scientific calculations in your browser using Pyodide. First use downloads Python and the necessary libraries, up to about 50 MB in total. Identifier lookups contact Crossref, OpenAlex or Open Library.
- **Self-hosted installations** use FastAPI for plots, statistical tests and sample-size calculations. Other tools run in the browser.
- **Drafts** stay in the current browser. PDF and image panel files are session-only. Export important work before clearing browser data or switching devices. For confidential work, use a local installation or a dedicated origin.

Review PDFs visually before submission. Removing metadata and extractable text cannot guarantee anonymity. See [PDF limitations](docs/TOOLS.md#pdf-limitations).

## Run locally

With Docker Compose installed, run the following commands.

```sh
git clone https://github.com/BalayogiG/researchkit.git
cd researchkit
docker compose up --build
```

Open [localhost:8000](http://127.0.0.1:8000/). To use another port, copy [.env.example](.env.example) to `.env` and change `PORT`.

## Development

The frontend uses Next.js, TypeScript and Tailwind CSS. The Python tools use NumPy, pandas, SciPy and Matplotlib.

- [Native installation, tests and adding a tool](CONTRIBUTING.md)
- [Architecture and publishing to GitHub Pages](docs/ARCHITECTURE.md)
- [FastAPI endpoints and examples](docs/API.md)

The `main` branch contains source code. The [gh-pages branch](https://github.com/BalayogiG/researchkit/tree/gh-pages) contains the published build.

## License

ResearchKit uses the [MIT License](LICENSE). Bundled [citation styles and locale](public/csl) retain their original attribution and license terms.
