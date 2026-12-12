import { Spec, Data, records, fields, check } from "../ui/base";
const blank = {
  reviewer: "",
  comment: "",
  response: "",
  change: "",
  page: "",
  status: "Pending",
};
export default {
  example: {
    title: "Response to reviewers",
    rows: [
      {
        ...blank,
        reviewer: "Reviewer 1",
        comment: "Please clarify the evaluation protocol.",
        response: "Thank you for this suggestion.",
        change: "Expanded the methods section.",
        page: "Page 4, lines 8–12",
        status: "In progress",
      },
    ],
  },
  help: "Group comments by reviewer and track each change. PDF uses your print dialog.",
  Input: (e) => (
    <>
      {fields(e, { title: "Letter title" })}
      {records(
        e,
        {
          reviewer: "Reviewer",
          comment: "~Comment",
          response: "~Response",
          change: "Manuscript change",
          page: "Page / lines",
          status: ["Status", "Pending", "In progress", "Resolved"],
        },
        blank,
      )}
    </>
  ),
  result(d) {
    const rows: Data[] = d.rows;
    check(
      rows.length && rows.every((r) => r.comment.trim() && r.reviewer.trim()),
      "Add a reviewer and comment for each entry.",
    );
    return {
      text:
        "# " +
        d.title +
        "\n\n" +
        Array.from(new Set(rows.map((r) => r.reviewer)))
          .map(
            (k) =>
              "## " +
              k +
              "\n\n" +
              rows
                .filter((r) => r.reviewer === k)
                .map(
                  (r, i) =>
                    `### Comment ${i + 1} · ${r.status}\n${r.comment}\n\n**Response** ${r.response}\n\n**Change** ${r.change} (${r.page})`,
                )
                .join("\n\n"),
          )
          .join("\n\n"),
    };
  },
} satisfies Spec;
