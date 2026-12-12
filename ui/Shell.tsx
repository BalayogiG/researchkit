"use client";
import { useEffect, useState, useRef } from "react";
import {
  Layers,
  Star,
  History,
  LayoutGrid,
  Moon,
  Sun,
  Search,
  List,
  ShieldCheck,
  CodeXml,
  ArrowLeft,
} from "lucide-react";
import { registry, categories } from "../registry";
import { get, set, clear } from "./storage";
import dynamic from "next/dynamic";
const root = (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/";
const Work = dynamic(() => import("./Work"));
import { Button } from "./button";
export default function Shell({ slug = "" }: { slug?: string }) {
  const t = registry.find((x) => x.id === slug),
    cat = categories.find((x) => x.id === slug);
  const [fav, setFavourites] = useState<string[]>([]),
    [recent, setRecent] = useState<string[]>([]),
    [q, setQuery] = useState(""),
    [dark, setDark] = useState(false),
    [list, setList] = useState(false),
    [mode, setMode] = useState("All tools"),
    ref = useRef<HTMLInputElement>(null);
  function theme(b: boolean) {
    setDark(b);
    document.documentElement.classList.toggle("dark", b);
    localStorage[(process.env.NEXT_PUBLIC_BASE_PATH || "") + "theme"] = b
      ? "dark"
      : "light";
  }
  useEffect(() => {
    theme(
      localStorage[(process.env.NEXT_PUBLIC_BASE_PATH || "") + "theme"] ===
        "dark",
    );
    get("fav").then((x) => setFavourites(x || []));
    get<string[]>("recent").then((x) => {
      const ids = t
        ? [t.id, ...(x || []).filter((i) => i !== t.id)].slice(0, 8)
        : x || [];
      setRecent(ids);
      if (t) set("recent", ids);
    });
    const hash = location.hash.slice(1);
    if (["Recent", "Favourites"].includes(hash)) setMode(hash);
    function key(e: KeyboardEvent) {
      if (
        (e.key === "/" &&
          !["INPUT", "TEXTAREA", "SELECT"].includes(
            (e.target as HTMLElement).tagName,
          )) ||
        ((e.ctrlKey || e.metaKey) && e.key === "k")
      ) {
        e.preventDefault();
        if (ref.current) ref.current.focus();
        else location.href = root + "#search";
      }
    }
    if (hash === "search") ref.current?.focus();
    window.addEventListener("keydown", key);
    if (process.env.NODE_ENV === "production")
      navigator.serviceWorker?.register(root + "sw.js");
    return () => window.removeEventListener("keydown", key);
  }, [t]);
  const items = (
    mode === "Recent"
      ? recent.flatMap((id) => registry.filter((x) => x.id === id))
      : registry
  ).filter(
    (x) =>
      (mode !== "Favourites" || fav.includes(x.id)) &&
      (q || !cat || cat === x.category) &&
      [x.name, x.description, x.keywords, x.category.name, ...x.formats]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  function star(id: string) {
    return (
      <Button
        variant="ghost"
        size="icon"
        aria-label="Favourite"
        aria-pressed={fav.includes(id)}
        onClick={() => {
          const a = fav.includes(id)
            ? fav.filter((i) => i !== id)
            : [...fav, id];
          setFavourites(a);
          set("fav", a);
        }}
      >
        <Star className={fav.includes(id) ? "gold" : ""} />
      </Button>
    );
  }
  return (
    <>
      <header>
        <div className="wrap flex items-center gap-6">
          <a className="brand flex items-center gap-2" href={root}>
            <Layers />
            ResearchKit
          </a>
          <nav className="flex gap-1">
            {[LayoutGrid, Star, History].map((Icon, i) => {
              let m = ["All tools", "Favourites", "Recent"][i];
              return (
                <a
                  key={m}
                  href={i ? root + "#" + m : root}
                  aria-label={m}
                  className={!t && m === mode ? "active" : ""}
                  onClick={(e) => {
                    if (!t && !cat) {
                      e.preventDefault();
                      setMode(m);
                      setQuery("");
                      history.replaceState(null, "", i ? "#" + m : root);
                    }
                  }}
                >
                  <Icon />
                  <span>{m}</span>
                </a>
              );
            })}
          </nav>
          <div className="ml-auto flex">
            {t && (
              <a href={root + "#search"} aria-label="Search" className="p-3">
                <Search />
              </a>
            )}
            <Button
              size="icon"
              variant="ghost"
              aria-label="Toggle theme"
              onClick={() => theme(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </Button>
          </div>
        </div>
      </header>
      {t ? (
        <main className="wrap py-8">
          <a href={root} className="flex gap-2 items-center">
            <ArrowLeft /> All tools
          </a>
          <div className="flex gap-3 items-center my-6">
            <i className={t.color}>
              <t.icon />
            </i>
            <h1>{t.name}</h1>
            {star(t.id)}
          </div>
          <Work tool={t} />
        </main>
      ) : (
        <>
          <section className="hero">
            <svg
              aria-hidden="true"
              viewBox="0 0 1440 300"
              preserveAspectRatio="none"
            >
              {Array.from({ length: 34 }, (_, i) => (
                <path
                  key={i}
                  d={`setMode-20 ${62 + i * 4} C130 ${-4 + i * 8} 190 ${330 - i * 6} 487 ${196 + i * 2} M960 ${155 + i * 3} C1170 ${300 - i * 4} 1280 ${-62 + i * 5} 1460 ${96 + i * 4}`}
                />
              ))}
            </svg>
            <h1>
              Small Tools. <span>Better Research.</span>
            </h1>
            <p>Everything you need for everyday research, in one place.</p>
            <div className="search">
              <Search />
              <input
                ref={ref}
                type="search"
                aria-label="Search tools"
                placeholder="Search tools..."
                value={q}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setMode("All tools");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && items.length)
                    location.href = items[0].route;
                }}
              />
              <kbd>/</kbd>
            </div>
          </section>
          <main className="wrap py-8">
            <div className="flex items-center justify-between mb-5">
              <h2>
                {q ? "Search results" : mode} <small>{items.length}</small>
              </h2>
              <div className="switch">
                {[LayoutGrid, List].map((I, i) => (
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={i ? "List" : "Grid"}
                    key={i}
                    className={+list === i ? "active" : ""}
                    onClick={() => setList(!!i)}
                  >
                    <I />
                  </Button>
                ))}
              </div>
            </div>
            {!q && (
              <div className="filters flex gap-2 mb-6">
                {[
                  { id: "", name: "All", icon: LayoutGrid },
                  ...categories.filter((c) =>
                    registry.some((t) => t.category === c),
                  ),
                ].map((c) => (
                  <a
                    className={(cat?.id || "") === c.id ? "active" : ""}
                    href={
                      root +
                      (c.id ? c.id + "/" : "") +
                      (mode === "All tools" ? "" : "#" + mode)
                    }
                    key={c.id}
                  >
                    <c.icon />
                    {c.name}
                  </a>
                ))}
              </div>
            )}
            <div className={list ? "rows" : "cards"}>
              {items.map((x) => (
                <article key={x.id}>
                  <a href={x.route}>
                    <i className={x.color}>
                      <x.icon />
                    </i>
                    <div>
                      <h3>{x.name}</h3>
                      <p>{x.description}</p>
                    </div>
                  </a>
                  {star(x.id)}
                </article>
              ))}
            </div>
            {!items.length && (
              <p role="status">
                {q
                  ? "No matching tools. Try another keyword."
                  : mode === "Recent"
                    ? "Open a tool to see it here."
                    : "Star a tool to save it here."}
              </p>
            )}
          </main>
        </>
      )}
      <footer className="wrap flex flex-wrap gap-6">
        <button
          onClick={() =>
            alert(
              process.env.NEXT_PUBLIC_BASE_PATH
                ? "Drafts and scientific calculations stay in your browser. Identifier lookups contact public metadata services. No analytics."
                : "Drafts and preferences stay in this browser. Server tools send inputs to this installation for processing. Lookups contact public metadata services. No analytics.",
            )
          }
        >
          <ShieldCheck />
          Privacy
        </button>
        <a href={root + "LICENSE.txt"}>
          <CodeXml />
          Open source · MIT
        </a>
        <button
          className="ml-auto"
          onClick={async () => {
            if (confirm("Delete all local drafts and preferences?")) {
              await clear();
              localStorage.removeItem(
                (process.env.NEXT_PUBLIC_BASE_PATH || "") + "theme",
              );
              location.href = root;
            }
          }}
        >
          Clear local data
        </button>
      </footer>
    </>
  );
}
