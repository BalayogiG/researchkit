// Read individual fields without expanding LaTeX macros or evaluating strings.
export function parseBib(source: string) {
  let i = 0;
  const entries: {
    citationKey: string;
    entryType: string;
    entryTags: Record<string, string>;
  }[] = [];
  const skip = () => {
    while (i < source.length) {
      if (source[i] === "%") {
        while (i < source.length && source[i] !== "\n") i++;
      } else if (/\s/.test(source[i])) i++;
      else break;
    }
  };
  function expect(c: string) {
    skip();
    if (source[i++] !== c) throw Error("Expected " + c);
  }
  function token() {
    skip();
    const start = i;
    while (i < source.length && !/[\s,{}()=]/.test(source[i])) i++;
    if (i === start) throw Error("Missing token");
    return source.slice(start, i);
  }
  function value() {
    skip();
    const delim = source[i];
    if (delim !== "{" && delim !== '"') return token();
    const start = ++i;
    let depth = 0;
    while (i < source.length) {
      const c = source[i++];
      if (c === "\\") {
        i++;
        continue;
      }
      if (!depth && c === (delim === "{" ? "}" : '"'))
        return source.slice(start, i - 1);
      if (c === "{") depth++;
      if (c === "}") depth--;
    }
    throw Error("Unclosed field");
  }
  while (i < source.length) {
    skip();
    if (i === source.length) break;
    expect("@");
    const entryType = token().toLowerCase();
    skip();
    const end = source[i] === "(" ? ")" : "}";
    expect(end === ")" ? "(" : "{");
    if (["comment", "string", "preamble"].includes(entryType))
      throw Error("Unsupported directive");
    const citationKey = token(),
      entryTags: Record<string, string> = Object.create(null);
    expect(",");
    skip();
    while (i < source.length && source[i] !== end) {
      const name = token().toLowerCase();
      expect("=");
      entryTags[name] = value();
      skip();
      if (source[i] !== end) expect(",");
      skip();
    }
    expect(end);
    entries.push({ citationKey, entryType, entryTags });
  }
  return entries;
}
