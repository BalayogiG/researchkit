import test from "node:test";
import assert from "node:assert/strict";
import table from "../tools/table";
import rebuttal from "../tools/rebuttal";
test("ranking", () =>
  assert.match(table.result(table.example).text, /textbf\{0.92\}/));
test("letter", () =>
  assert.match(rebuttal.result(rebuttal.example).text, /Reviewer 1/));
import metric from "../tools/metric";
import equation from "../tools/equation";
import citation, { lookup } from "../tools/citation";
import words from "../tools/words";
import bib from "../tools/bib";
test("accuracy", () =>
  assert.match(metric.result(metric.example).text, /0.8500/));
test("MathML", () =>
  assert.match(equation.result(equation.example).files.MathML, /<mfrac>/));
test("styles", () => {
  for (const style of ["APA", "Chicago", "MLA", "IEEE", "Harvard"])
    assert.match(
      citation.result({ ...citation.example, style }).text,
      /Watson/i,
    );
});
test("word limit", () => assert.match(words.result(words.example).text, /250/));
test("bib keys", () =>
  assert.match(bib.result(bib.example).text, /Watson1953/));
test("DOI lookup", { skip: !process.env.LIVE }, async () =>
  assert.equal(
    ((await lookup(citation.example.query)) as any).doi.toLowerCase(),
    citation.example.query,
  ),
);
import journal from "../tools/journal";
import tracker from "../tools/tracker";
import panel from "../tools/panel";
import pdf from "../tools/pdf";
import figure from "../tools/figure";
import stats from "../tools/stats";
import sample from "../tools/sample";
import doi from "../tools/doi";
test("weekly journal", () =>
  assert.match(journal.result(journal.example).text, /Week of/));
test("tracker calendar", () =>
  assert.match(
    tracker.result({
      rows: [{ ...tracker.example.rows[0], deadline: "2027-01-01" }],
    }).files.ICS,
    /20270101/,
  ));
test("panel caption", () =>
  assert.match(panel.result(panel.example).text, /\(b\)/));
test("PDF rectangle bounds", () =>
  assert.throws(
    () => pdf.result({ pages: [{}], boxes: "1,30,50,95,5" }),
    /bounds/,
  ));
test("server tools wait for calculation", () => {
  for (const s of [figure, stats, sample])
    assert.throws(() => s.result(s.example));
});
test("resolver export", () =>
  assert.match(doi.result(doi.example).files.RIS, /171737/));
test("escape table markup", () =>
  assert.doesNotMatch(
    table.result({ ...table.example, a: [["<img src=x>"]] }).files.HTML,
    /<img/,
  ));
import { parseGrid, validateArchive } from "../tools/imports";
test("CSV quoting and TSV", () => {
  assert.deepEqual(parseGrid('"a,b",x\n1,2'), [
    ["a,b", "x"],
    ["1", "2"],
  ]);
  assert.deepEqual(parseGrid("a\tb"), [["a", "b"]]);
  assert.throws(() => parseGrid('"bad'));
  assert.throws(() => validateArchive(new ArrayBuffer(30)));
});
test("nested BibTeX values and duplicates", () => {
  const row =
    '@article{a, title={The {ABC} Study}, author="Doe, J.", year=2022}';
  const text = bib.result({ bib: row + "\n" + row }).text;
  assert.equal(text.match(/@article/g)?.length, 1);
  assert.match(text, /The \{ABC\} Study/);
});
