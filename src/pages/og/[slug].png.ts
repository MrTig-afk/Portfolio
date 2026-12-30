import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { readFileSync } from "node:fs";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";

// Link-preview cards (PRD FR-META-2), drawn at build time in the paper look.
const font = (p: string) => readFileSync(new URL(`../../../node_modules/${p}`, import.meta.url));
const fonts = [
  { name: "Newsreader", data: font("@fontsource/newsreader/files/newsreader-latin-400-normal.woff"), weight: 400 as const },
  { name: "Geist Mono", data: font("@fontsource/geist-mono/files/geist-mono-latin-400-normal.woff"), weight: 400 as const },
];

const photo = `data:image/jpeg;base64,${readFileSync("src/assets/og-photo.jpg").toString("base64")}`;

interface Card { kicker: string; title: string; foot: string }

export async function getStaticPaths() {
  const projects = await getCollection("projects");
  const notes = await getCollection("notes", (n) => !n.data.draft && !n.data.external_url);
  const cards: { slug: string; card: Card }[] = [
    { slug: "home", card: { kicker: "mrtig.dev", title: "Kaushik Narumanchi", foot: "AI & Backend Engineer" } },
    { slug: "work", card: { kicker: "mrtig.dev / work", title: "Things I built and run", foot: `${projects.length} case studies` } },
    { slug: "blogs", card: { kicker: "mrtig.dev / blogs", title: "Blogs", foot: "What I learned building these" } },
    { slug: "about", card: { kicker: "mrtig.dev / about", title: "About Kaushik", foot: "Experience, skills and resume" } },
    ...projects.map((p) => ({ slug: `work-${p.id}`, card: { kicker: "mrtig.dev / work", title: p.data.name, foot: `${p.data.kind} · ${p.data.key_number.value} ${p.data.key_number.label}` } })),
    ...notes.map((n) => ({ slug: `blogs-${n.id}`, card: { kicker: "mrtig.dev / blogs", title: n.data.title, foot: n.data.summary } })),
  ];
  return cards.map(({ slug, card }) => ({ params: { slug }, props: card }));
}

const el = (type: string, style: Record<string, unknown>, children: unknown) => ({ type, props: { style, children } });

export const GET: APIRoute = async ({ props }) => {
  const { kicker, title, foot } = props as Card;
  const mono = { fontFamily: "Geist Mono", fontSize: 20, lineHeight: 1.4, color: "#6f675e" };
  const side = { width: 285, height: 630, boxSizing: "border-box", display: "flex", flexDirection: "column", padding: "40px 22px" };
  // The photo is the middle 630 x 630: WhatsApp and others crop the card to that square.
  const tree = el("div", { width: 1200, height: 630, display: "flex", background: "#efe9df" }, [
    el("div", { ...side, justifyContent: "space-between" }, [
      el("div", mono, kicker),
      el("div", { fontFamily: "Newsreader", fontSize: title.length > 40 ? 32 : 39, lineHeight: 1.08, color: "#22201c", letterSpacing: -1 }, title),
    ]),
    { type: "img", props: { src: photo, width: 630, height: 630, style: { flexShrink: 0 } } },
    el("div", { ...side, justifyContent: "flex-end" }, [el("div", mono, foot.length > 76 ? `${foot.slice(0, 75).trimEnd()}…` : foot)]),
  ]);
  const svg = await satori(tree as any, { width: 1200, height: 630, fonts });
  const png = new Resvg(svg).render().asPng();
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
};
