import { Spec, Data, fields, records, check } from "../ui/base";
const today = () => new Date().toLocaleDateString("sv-SE");
const labels = {
  date: "Date (YYYY-MM-DD)",
  project: "Project",
  experiment: "Experiment",
  observations: "Observations",
  achievements: "Achievements",
  blockers: "Blockers",
  next: "Next steps",
};
export default {
  example: {
    period: "Week",
    filter: "",
    rows: [
      {
        date: today(),
        project: "Pilot study",
        experiment: "Check instrument repeatability",
        observations: "One reading missing",
        achievements: "Completed first run",
        blockers: "Missing reading",
        next: "Repeat measurement",
      },
    ],
  },
  help: "Group entries by Monday-start week or calendar month. Leave the project filter empty to show all.",
  Input: (e) => (
    <>
      {fields(e, {
        period: ["Summary", "Week", "Month"],
        filter: "Filter project",
      })}
      {records(e, labels, { date: today(), project: e.d.filter })}
    </>
  ),
  result(d) {
    const grouped = new Map<string, string[]>();
    for (const row of d.rows as Data[]) {
      const date = new Date(row.date + "T00:00:00Z");
      check(
        row.project?.trim() &&
          isFinite(+date) &&
          date.toISOString().startsWith(row.date),
        "Enter a project and valid ISO date.",
      );
      if (!row.project.toLowerCase().includes(d.filter.toLowerCase())) continue;
      date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
      const k =
        row.project +
        " · " +
        (d.period === "Month"
          ? row.date.slice(0, 7)
          : "Week of " + date.toISOString().slice(0, 10));
      grouped.set(k, [
        ...(grouped.get(k) || []),
        Object.entries(labels)
          .filter(([f]) => f !== "project" && row[f])
          .map(([f, v]) => "**" + v + "** " + row[f])
          .join("\n\n"),
      ]);
    }
    check(grouped.size, "No matching entries.");
    return {
      text: Array.from(
        grouped,
        ([k, a]) => "## " + k + " (" + a.length + ")\n\n" + a.join("\n\n"),
      ).join("\n\n"),
    };
  },
} satisfies Spec;
