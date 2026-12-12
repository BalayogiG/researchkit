import { Button } from "./button";
export type Data = Record<string, any>;
export type Editor = {
  d: Data;
  u: (patch: Data) => void;
  run: (fn: () => Promise<void>) => void;
};
export type Result = {
  text: string;
  preview?: React.ReactNode;
  files?: Record<string, string | Blob>;
  download?: (format: string) => Promise<Blob>;
};
export type Spec = {
  example: Data;
  help: string;
  Input: (props: Editor) => React.ReactNode;
  result: (d: Data) => Result;
  volatile?: boolean;
};
export function Field({
  label,
  value,
  on,
  options,
  area = false,
}: {
  label: string;
  value: string;
  on: (v: string) => void;
  options?: string[];
  area?: boolean;
}) {
  const props = { value, onChange: (e: any) => on(e.target.value) };
  return (
    <label>
      {label}
      {options ? (
        <select {...props}>
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : area ? (
        <textarea {...props} />
      ) : (
        <input {...props} />
      )}
    </label>
  );
}
export function fields(
  { d, u }: Editor,
  config: Record<string, string | [string, ...string[]]>,
) {
  return Object.entries(config).map(([k, v]) => (
    <Field
      key={k}
      label={typeof v === "string" ? v.replace(/^~/, "") : v[0]}
      area={typeof v === "string" && v.startsWith("~")}
      options={typeof v === "string" ? undefined : v.slice(1)}
      value={d[k] ?? ""}
      on={(x) => u({ [k]: x })}
    />
  ));
}
export function Upload({
  e,
  accept,
  on,
  multiple = false,
}: {
  e: Editor;
  accept: string;
  on: (file: File, all: File[]) => Promise<void>;
  multiple?: boolean;
}) {
  return (
    <label>
      Import {accept}
      <input
        type="file"
        multiple={multiple}
        accept={accept}
        onChange={(event) => {
          const a = Array.from(event.target.files || []);
          event.target.value = "";
          if (a.length)
            e.run(async () => {
              if (
                a.reduce((s, f) => s + f.size, 0) > 10000000 ||
                a.some(
                  (f) =>
                    !accept
                      .split(",")
                      .includes("." + f.name.split(".").pop()?.toLowerCase()),
                )
              )
                throw Error("Check file type and 10 MB total limit.");
              await on(a[0], a);
            });
        }}
      />
    </label>
  );
}
export function records(
  e: Editor,
  labels: Record<string, string | string[]>,
  blank: Data,
) {
  const rows: Data[] = e.d.rows;
  return (
    <>
      {rows.map((row, i) => (
        <div key={i} className="grid gap-3 border-b pb-4">
          {fields(
            {
              ...e,
              d: row,
              u: (p) =>
                e.u({
                  rows: rows.map((r, j) => (i === j ? { ...r, ...p } : r)),
                }),
            },
            labels as any,
          )}
          <Button onClick={() => e.u({ rows: rows.filter((_, j) => j !== i) })}>
            Remove #{i + 1}
          </Button>
        </div>
      ))}
      <Button onClick={() => e.u({ rows: [...rows, blank] })}>Add entry</Button>
    </>
  );
}
export function check(ok: unknown, message: string) {
  if (!ok) throw Error(message);
}
export async function api(path: string, data: Data) {
  if (process.env.NEXT_PUBLIC_BASE_PATH)
    return (await import("./science")).science(path, data);
  let r = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!r.ok)
    throw Error(
      (await r.json().catch(() => ({}))).detail || "Server unavailable",
    );
  return r;
}
