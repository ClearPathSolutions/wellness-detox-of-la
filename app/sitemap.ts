import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getClarionFeed, isoDay, postPath } from "@/lib/clarion-blog";
import { site } from "@/lib/site";
import { treatmentSlugs } from "@/lib/data/treatment";
import { admissionsSlugs } from "@/lib/data/admissions";
import { areaSlugs } from "@/lib/data/areas";
import { blogPosts, postSlugs } from "@/lib/data/blog";
import { editorialPolicyReady, EDITORIAL_POLICY_PATH } from "@/lib/editorial";

/**
 * Last-modified dates.
 *
 * Previously every URL was stamped with `new Date()` at build time, so each
 * deploy told crawlers all 44 pages had changed — which devalues the signal and
 * also destroys the production-vs-build diff that cutover checks depend on.
 *
 * Blog posts carry a real publication date, so they use it. Everything else uses
 * a single constant that is **stable across deploys** and should be bumped by
 * hand when that content is actually revised.
 */
const CONTENT_REVISED = "2026-08-10";

/**
 * Clarion posts (/blog/{slug}) are published at any time, without a deploy,
 * so this sitemap is rendered per request rather than frozen at build:
 * `connection()` opts it into dynamic rendering (on Vercel a Next 16 sitemap
 * that does not is served as the build-time copy forever, whatever its
 * revalidate). The Clarion feed itself is cached for five minutes
 * (lib/clarion-blog.ts), so this costs one cached fetch. Each post's lastmod is
 * its publish date; /blog takes the newest one.
 *
 * A feed Clarion could not serve leaves the posts out of this one response
 * (getClarionFeed logs it) rather than failing; errors are not cached.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const feed = await getClarionFeed();
  const clarion = feed.posts
    .map((p) => ({ path: postPath(p.slug), day: isoDay(p.published_at) }))
    .filter((p): p is { path: string; day: string } => !!p.day);
  const newestPost = clarion.map((p) => p.day).sort().at(-1);
  const postDates = new Map<string, string>([
    ...blogPosts.map((p): [string, string] => [`/${p.slug}`, p.date]),
    ...clarion.map((p): [string, string] => [p.path, p.day]),
  ]);
  if (newestPost) {
    const archiveNewest = blogPosts.map((p) => p.date).sort().at(-1) ?? CONTENT_REVISED;
    postDates.set("/blog", [CONTENT_REVISED, archiveNewest, newestPost].sort().at(-1)!);
  }

  const core = [
    "",
    "/about",
    "/about/our-story",
    "/about/meet-the-team",
    "/about/areas-we-serve",
    "/treatment",
    "/tour",
    "/admissions",
    "/admissions/verify-your-insurance",
    "/contact",
    "/blog",
    "/privacy-policy",
    "/notice-of-privacy-practices",
    "/sms-terms",
    "/terms-of-service",
  ];
  const treatment = treatmentSlugs.map((s) => `/treatment/${s}`);
  const admissions = admissionsSlugs.map((s) => `/admissions/${s}`);
  const areas = areaSlugs.map((s) => `/about/areas-we-serve/${s}`);
  const posts = postSlugs.map((s) => `/${s}`);

  // Listed only once the policy is signed off and indexable (lib/editorial.ts).
  const editorialPolicy = editorialPolicyReady ? [EDITORIAL_POLICY_PATH] : [];

  const all = [
    ...core,
    ...treatment,
    ...admissions,
    ...areas,
    ...posts,
    ...clarion.map((p) => p.path),
    ...editorialPolicy,
  ];

  return all.map((path) => ({
    url: `${site.url}${path}`,
    lastModified: postDates.get(path) ?? CONTENT_REVISED,
    changeFrequency: "monthly",
    priority:
      path === ""
        ? 1
        : path === "/admissions/verify-your-insurance"
          ? 0.9 // primary conversion page
          : path.startsWith("/treatment/") || path === "/treatment"
            ? 0.8
            : 0.7,
  }));
}
