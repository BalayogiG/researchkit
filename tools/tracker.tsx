import { Spec, records, check } from "../ui/base";
const today = () => new Date().toLocaleDateString("sv-SE");
const stages = [
  "Submitted",
  "Under review",
  "Revision",
  "Resubmitted",
  "Accepted",
  "Rejected",
  "Withdrawn",
];
export default {
  example: {
    rows: [
      {
        title: "Pilot study",
        venue: "Journal submission",
        date: today(),
        deadline: "",
        stage: "Submitted",
        history: "",
      },
    ],
  },
  help: "Changing a stage appends a dated history entry. ICS includes revision deadlines as all-day events.",
  Input: (e) =>
    records(
      {
        ...e,
        u: ({ rows }) =>
          e.u({
            rows: rows.map((r: any, i: number) =>
              rows.length === e.d.rows.length && r.stage !== e.d.rows[i].stage
                ? {
                    ...r,
                    history:
                      (r.history || "") +
                      "\n" +
                      today() +
                      " " +
                      e.d.rows[i].stage +
                      " → " +
                      r.stage,
                  }
                : r,
            ),
          }),
      },
      {
        title: "Manuscript",
        venue: "Journal / conference",
        date: "Submitted (YYYY-MM-DD)",
        deadline: "Revision due (YYYY-MM-DD, optional)",
        stage: ["Stage", ...stages],
        history: "~History",
      },
      { date: today(), stage: stages[0] },
    ),
  result(d) {
    check(d.rows.length, "Add a submission.");
    const events: string[] = [];
    const text = d.rows
      .map((r: any, i: number) => {
        check(
          r.title &&
            r.venue &&
            [r.date, ...(r.deadline ? [r.deadline] : [])].every(
              (v) =>
                /^\d{4}-\d\d-\d\d$/.test(v) &&
                isFinite(Date.parse(v)) &&
                new Date(v).toISOString().startsWith(v),
            ),
          "Check titles, venues and dates.",
        );
        if (r.deadline)
          events.push(
            "BEGIN:VEVENT",
            "UID:" + i + "-" + r.date + "@researchkit",
            "DTSTAMP:" +
              new Date().toISOString().replace(/[-:]/g, "").split(".")[0] +
              "Z",
            "DTSTART;VALUE=DATE:" + r.deadline.replaceAll("-", ""),
            "SUMMARY:Revision " + r.title.replace(/[\r\n,;\\]/g, " "),
            "END:VEVENT",
          );
        return (
          r.title +
          " · " +
          r.venue +
          "\n" +
          r.stage +
          " · " +
          (Date.parse(today()) - Date.parse(r.date)) / 86400000 +
          " days since " +
          r.date +
          "\nDue " +
          (r.deadline || "—") +
          "\n" +
          (r.history || "")
        );
      })
      .join("\n\n");
    return {
      text,
      files: {
        ICS: [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          "PRODID:-//ResearchKit//EN",
          ...events,
          "END:VCALENDAR",
          "",
        ].join("\r\n"),
      },
    };
  },
} satisfies Spec;
