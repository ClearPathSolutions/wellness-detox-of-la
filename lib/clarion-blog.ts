import { clarionSiteKey } from "@/lib/clarion-server";
import { facilityTeam, regionalTeam } from "@/lib/data/team";
import { ORGANIZATION_ID } from "@/lib/editorial";
import { site } from "@/lib/site";
import { uniqueSlug } from "@/lib/slug";

/**
 * Clarion-authored blog posts, fetched on the server and rendered with this
 * site's own templates at /blog and /blog/{slug} (ClickUp 1dfjb8ttqkx).
 *
 * This replaced the browser embed (blog-embed.v1.js). The embed rendered posts
 * after page load at /blog?post={slug}, every one of which carried the blog
 * index's title, description and canonical, so no post could be indexed, and
 * every post-to-post link Clarion writes (/blog/{slug}) was a 404.
 *
 * The archive posts from the WordPress site are a separate thing: they live in
 * lib/data/blog.ts and are served at the root (/{slug}) by app/[slug].
 *
 * FRESHNESS. Successful responses are cached for REVALIDATE seconds, so a post
 * published in Clarion appears on /blog, at /blog/{slug} and in sitemap.xml
 * within five minutes, without a deploy. Next's fetch cache keeps 200s only, so
 * an outage is never cached. (Ported from The Ohio Recovery Collective.)
 */

export const CLARION_TAG = "clarion";

/** Seconds. Route segment configs repeat it as a literal (they must be one). */
export const REVALIDATE = 300;

const CLARION_API = site.widgets.clarion.api;
const CACHE: RequestInit = { next: { revalidate: REVALIDATE, tags: [CLARION_TAG] } };
const TIMEOUT_MS = 10_000;
const MAX_PAGES = 20;

export type ClarionFeedPost = {
  slug: string;
  title: string;
  excerpt: string | null;
  cover_image_url: string | null;
  cover_image_alt?: string | null;
  author_name: string | null;
  published_at: string | null;
  meta_title?: string | null;
  seo_meta?: {
    title?: string;
    description?: string;
    json_ld?: unknown;
  } | null;
};

export type ClarionPost = ClarionFeedPost & {
  body_html: string;
  sources?: { n?: number; citation?: string; url?: string }[] | null;
  service_page_links?: { label?: string; url?: string }[] | null;
  cta_config?: {
    phone?: string;
    insurance_verification_url?: string | null;
    self_assessment_url?: string | null;
  } | null;
  medically_reviewed_by?: string | null;
  medically_reviewed_by_credentials?: string | null;
  medically_reviewed_by_url?: string | null;
  medically_reviewed_on?: string | null;
};

/**
 * A build awaits the feed while prerendering, and a static route that runs past
 * 60s fails the deploy. A race rather than an AbortSignal, because Next drops
 * the signal on background revalidation.
 */
function timed(url: string): Promise<Response> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout")), TIMEOUT_MS);
  });
  return Promise.race([fetch(url, CACHE), timeout]).finally(() => clearTimeout(timer));
}

export const isSlug = (s: unknown): s is string =>
  typeof s === "string" && /^[a-z0-9][a-z0-9-]{0,199}$/.test(s);

/* -------------------------------------------------------------------------- */
/* Addresses                                                                   */
/* -------------------------------------------------------------------------- */

const HOST = new URL(site.url).hostname.replace(/^www\./, "");
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Any address Clarion may use for this site, at the start of a URL: the live
 * domain with or without www, and the Vercel project address Clarion still has
 * on file (it writes that one into every post's JSON-LD).
 */
const OWN_ORIGIN = new RegExp(
  `^https?://(?:(?:www\\.)?${escapeRe(HOST)}|wellness-detox-of-la(?:-[a-z0-9-]+)?\\.vercel\\.app)(?=[/?#]|$)`,
  "i",
);
const CLARION_IMAGE = `${CLARION_API}/blog/public/image/`;
const CLARION_IMAGE_INLINE = `${CLARION_API}/blog/public/image-inline/`;

/**
 * An image on this site's own domain, as a relative path.
 *
 * Clarion hands covers out as https://www.wellnessdetoxla.com/blog-images/…,
 * and www 308s to the apex. The browser follows the redirect, but the CSP's
 * img-src allows 'self' only, so the cover was blocked. next.config.ts rewrites
 * /blog-images/ to Clarion's bytes (no redirect), so a relative path loads on
 * the live domain and on preview deploys alike.
 */
export function onSiteImage(src: string): string {
  if (src.startsWith(CLARION_IMAGE)) return `/blog-images/${src.slice(CLARION_IMAGE.length)}`;
  if (src.startsWith(CLARION_IMAGE_INLINE)) return `/blog-images/${src.slice(CLARION_IMAGE_INLINE.length)}`;
  return src.replace(OWN_ORIGIN, "");
}

/** An absolute image URL on the live domain, for og:image and JSON-LD. */
export function absoluteImage(src: string): string {
  const rel = onSiteImage(src);
  return rel.startsWith("/") ? `${site.url}${rel}` : rel;
}

/**
 * A link to one of this site's pages as a root-relative path without a
 * trailing slash (trailingSlash: false, so `/x/` costs a 308), or null when it
 * points somewhere else.
 */
export function internalPath(href: string): string | null {
  let path: string;
  if (OWN_ORIGIN.test(href)) {
    const u = new URL(href.replace(OWN_ORIGIN, site.url));
    path = `${u.pathname}${u.search}${u.hash}`;
  } else if (/^\/(?!\/)/.test(href)) {
    path = href;
  } else {
    return null;
  }
  return path.replace(/^(\/.*?)\/+(?=$|[?#])/, "$1") || "/";
}

export const postPath = (slug: string) => `/blog/${slug}`;
export const postUrl = (slug: string) => `${site.url}${postPath(slug)}`;

/* -------------------------------------------------------------------------- */
/* Fetching                                                                    */
/* -------------------------------------------------------------------------- */

function withSiteImages<T extends ClarionFeedPost>(post: T): T {
  return {
    ...post,
    cover_image_url: post.cover_image_url ? onSiteImage(post.cover_image_url) : null,
  };
}

/**
 * Every published post, newest first. Never throws: `ok: false` means "Clarion
 * was unreachable" (or the key is not set), which callers must not present as
 * "there are no posts".
 */
export async function getClarionFeed(): Promise<{ ok: boolean; posts: ClarionFeedPost[] }> {
  const key = clarionSiteKey();
  if (!key) return { ok: false, posts: [] };
  try {
    const posts: ClarionFeedPost[] = [];
    const seen = new Set<string>();
    let cursor: string | null = null;

    for (let page = 0; page < MAX_PAGES; page++) {
      const url = new URL(`${CLARION_API}/blog/public/feed`);
      url.searchParams.set("site_key", key);
      url.searchParams.set("limit", "50");
      if (cursor) url.searchParams.set("cursor", cursor);

      const res = await timed(url.toString());
      if (!res.ok) throw new Error(`feed ${res.status}`);
      const body = (await res.json()) as { posts?: ClarionFeedPost[]; next_cursor?: string | null };
      posts.push(
        ...(body.posts ?? [])
          .filter((p) => isSlug(p?.slug) && typeof p.title === "string")
          .map(withSiteImages),
      );

      const next = body.next_cursor ?? null;
      if (!next || seen.has(next)) break;
      seen.add(next);
      cursor = next;
    }
    return { ok: true, posts };
  } catch (e) {
    // Loud on purpose: a build with no posts looks the same as Clarion having none.
    console.warn("[clarion] blog feed unavailable", e);
    return { ok: false, posts: [] };
  }
}

/**
 * One published post, or null when Clarion says it does not exist. Throws when
 * Clarion cannot be reached, so a real post is never answered with a 404 (and
 * a cached 404 at that) because the API blinked.
 */
export async function getClarionPost(slug: string): Promise<ClarionPost | null> {
  if (!isSlug(slug)) return null;
  const key = clarionSiteKey();
  if (!key) throw new Error("[clarion] CLARION_SITE_KEY is not set");
  const url = new URL(`${CLARION_API}/blog/public/post`);
  url.searchParams.set("site_key", key);
  url.searchParams.set("slug", slug);

  const res = await timed(url.toString());
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`[clarion] post fetch failed (${res.status})`);
  const post = (await res.json()) as ClarionPost;
  if (!isSlug(post?.slug) || typeof post.body_html !== "string") return null;
  return withSiteImages(post);
}

/* -------------------------------------------------------------------------- */
/* What a page shows                                                           */
/* -------------------------------------------------------------------------- */

/** Clarion's SEO title, used as written: no brand is appended. */
export function postTitle(p: ClarionFeedPost): string {
  return (p.seo_meta?.title || p.meta_title || p.title).trim();
}

export function postDescription(p: ClarionFeedPost): string | undefined {
  return (p.seo_meta?.description || p.excerpt || "").trim() || undefined;
}

/** Never empty: an image with no alt text is read out as its URL. */
export function coverAlt(p: ClarionFeedPost): string {
  return p.cover_image_alt?.trim() || p.title;
}

export function displayDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "America/Los_Angeles",
      });
}

/** YYYY-MM-DD, for the sitemap's lastmod. */
export function isoDay(iso: string | null): string | undefined {
  if (!iso) return undefined;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 10);
}

/**
 * The medical reviewer as one of this site's team members, when Clarion's name
 * matches one with a bio page. Clarion links the reviewer to the team listing;
 * the bio page is the better target, and its `#person` @id is the one the
 * archive posts already use (lib/byline.ts), so both describe the same person.
 */
export function reviewerOnSite(post: ClarionPost): { name: string; bioPath: string; personId: string } | null {
  const name = post.medically_reviewed_by?.trim();
  if (!name) return null;
  const bare = (s: string) => s.replace(/^dr\.?\s+/i, "").replace(/,.*$/, "").trim().toLowerCase();
  const m = [...facilityTeam, ...regionalTeam].find((x) => x.bio?.length && bare(x.name) === bare(name));
  if (!m) return null;
  const bioPath = `/about/meet-the-team/${m.slug}`;
  return { name: m.name, bioPath, personId: `${site.url}${bioPath}#person` };
}

type Node = Record<string, unknown>;
const isNode = (v: unknown): v is Node => !!v && typeof v === "object" && !Array.isArray(v);
const typesOf = (n: Node): string[] => {
  const t = n["@type"];
  return Array.isArray(t) ? t.map(String) : typeof t === "string" ? [t] : [];
};
const ARTICLE_TYPES = new Set(["Article", "BlogPosting", "NewsArticle", "MedicalScholarlyArticle"]);

/**
 * Clarion's JSON-LD, corrected for this site:
 *
 * - Every address is on the live domain. Clarion writes the Vercel project
 *   address (wellness-detox-of-la.vercel.app) for the organization, author,
 *   page and breadcrumb, and www.wellnessdetoxla.com for the cover image.
 * - Clarion's Organization node is dropped and every reference to it points
 *   at the site's one business node (`${site.url}/#business`, root layout), so
 *   the facility is not described twice.
 * - The reviewer is this site's team member when one matches (same @id as the
 *   archive posts, url = bio page).
 * - `reviewedBy` sits on the MedicalWebPage, never on the Article: any found
 *   on an Article node is moved.
 */
export function postJsonLd(post: ClarionPost): unknown | null {
  const ld = post.seo_meta?.json_ld;
  if (!isNode(ld)) return null;

  const orgIds = new Set<string>();
  const graph0 = Array.isArray(ld["@graph"]) ? (ld["@graph"] as unknown[]).filter(isNode) : [];
  for (const n of graph0) {
    if (typesOf(n).includes("Organization") && typeof n["@id"] === "string") orgIds.add(n["@id"]);
  }

  const reviewer = reviewerOnSite(post);
  const reviewerIds = new Set<string>();
  for (const n of graph0) {
    if (
      typesOf(n).includes("Person") &&
      typeof n["@id"] === "string" &&
      typeof n.name === "string" &&
      reviewer &&
      n.name.trim() === post.medically_reviewed_by?.trim()
    ) {
      reviewerIds.add(n["@id"]);
    }
  }

  const fixString = (s: string): string => {
    if (orgIds.has(s)) return ORGANIZATION_ID;
    if (reviewer && reviewerIds.has(s)) return reviewer.personId;
    if (!OWN_ORIGIN.test(s)) return s;
    const rel = s.replace(OWN_ORIGIN, "");
    if (rel.startsWith("/blog-images/")) return `${site.url}${rel}`;
    // Home: "https://…vercel.app" or ".../" -> https://wellnessdetoxla.com
    if (rel === "" || rel === "/") return site.url;
    return `${site.url}${rel.replace(/\/+(?=$|[?#])/, "")}`;
  };
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") return fixString(v);
    if (Array.isArray(v)) return v.map(walk);
    if (isNode(v)) return Object.fromEntries(Object.entries(v).map(([k, val]) => [k, walk(val)]));
    return v;
  };

  let graph = graph0
    .filter((n) => !(typeof n["@id"] === "string" && orgIds.has(n["@id"])))
    .map((n) => walk(n) as Node);

  if (reviewer) {
    graph = graph.map((n) =>
      n["@id"] === reviewer.personId ? { ...n, url: `${site.url}${reviewer.bioPath}` } : n,
    );
  }

  // reviewedBy belongs to the MedicalWebPage.
  let moved: unknown = undefined;
  graph = graph.map((n) => {
    if (typesOf(n).some((t) => ARTICLE_TYPES.has(t)) && "reviewedBy" in n) {
      const { reviewedBy, ...rest } = n;
      moved ??= reviewedBy;
      return rest;
    }
    return n;
  });
  if (moved !== undefined) {
    graph = graph.map((n) =>
      typesOf(n).includes("MedicalWebPage") && !("reviewedBy" in n) ? { ...n, reviewedBy: moved } : n,
    );
  }

  const rest = walk(Object.fromEntries(Object.entries(ld).filter(([k]) => k !== "@graph"))) as Node;
  return graph0.length ? { ...rest, "@graph": graph } : walk(ld);
}

/* -------------------------------------------------------------------------- */
/* The body                                                                    */
/* -------------------------------------------------------------------------- */

/** Whether the body already carries a References / Sources section. */
export function hasReferences(html: string): boolean {
  return /<h[2-4][^>]*>\s*(references|sources|citations)\s*<\/h[2-4]>/i.test(html);
}

/**
 * Prepares `body_html` for `dangerouslySetInnerHTML`. Clarion is trusted; the
 * stripping is defence in depth.
 *
 * - The page's one H1 is the post title, so any h1 in the body becomes an h2.
 * - Every h2/h3/h4 has an id (Clarion's own where it set one), so the post's
 *   table of contents and outside links can land on a section.
 * - Links to this site (absolute, www, vercel.app or root-relative) become
 *   root-relative paths without a trailing slash, so none of them hits a 308.
 * - Tables scroll sideways inside their own box instead of widening the page.
 * - Body images get alt text, lazy loading, and this site's image address as
 *   a relative path.
 */
export function processBody(html: string): string {
  const seen = new Set<string>(
    [...html.matchAll(/<h[2-4]\b[^>]*\sid\s*=\s*"([^"]+)"/gi)].map((m) => m[1]),
  );
  return html
    .split(CLARION_IMAGE)
    .join("/blog-images/")
    .replace(/<(script|style|iframe|object|embed)\b[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<(script|style|iframe|object|embed)\b[^>]*\/?>/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(
      /(href|src|xlink:href|action|formaction)\s*=\s*(["']?)\s*(?:javascript|vbscript|data:text\/html)[^"'\s>]*\2/gi,
      '$1="#"',
    )
    .replace(/<(\/?)h1\b/gi, "<$1h2")
    .replace(/<(h[2-4])\b([^>]*)>([\s\S]*?)<\/\1>/gi, (whole, tag: string, attrs: string, inner: string) => {
      if (/\sid\s*=/i.test(attrs)) return whole;
      const text = inner
        .replace(/<[^>]+>/g, "")
        .replace(/&amp;/g, "&")
        .replace(/&[a-z#0-9]+;/gi, " ");
      return `<${tag}${attrs} id="${uniqueSlug(text, seen)}">${inner}</${tag}>`;
    })
    .replace(/\shref\s*=\s*"([^"]+)"/gi, (whole, href: string) => {
      const path = internalPath(href);
      return path ? ` href="${path}"` : whole;
    })
    .replace(/(\ssrc=")([^"]+)"/gi, (_, lead: string, src: string) => `${lead}${onSiteImage(src)}"`)
    .replace(/<table\b/gi, '<div class="table-scroll"><table')
    .replace(/<\/table>/gi, "</table></div>")
    .replace(/<img\b([^>]*?)\/?>/gi, (_, attrs: string) => {
      let a = attrs;
      if (!/\salt\s*=/i.test(a)) a += ' alt=""';
      if (!/\sloading\s*=/i.test(a)) a += ' loading="lazy"';
      if (!/\sdecoding\s*=/i.test(a)) a += ' decoding="async"';
      return `<img${a}>`;
    })
    .replace(/<p>\s*<\/p>/gi, "");
}
