import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";
import { PageHero } from "@/components/PageHero";
import { Container } from "@/components/ui";
import { Button } from "@/components/ui";
import { coverAlt, displayDate, getClarionFeed, postPath } from "@/lib/clarion-blog";
import { postsByDate } from "@/lib/data/blog";
import { site } from "@/lib/site";

/**
 * Blog index.
 *
 * Latest posts are written and published in Clarion and rendered here on the
 * server, each card a real <a href> to the post's own page at /blog/{slug}
 * (ClickUp 1dfjb8ttqkx). This replaced Clarion's browser embed, which put no
 * post in the HTML and kept every post at /blog?post={slug} under this page's
 * canonical, so none could be indexed. Those old addresses 301 to the new ones
 * (proxy.ts).
 *
 * The archive section below lists the WordPress-era posts from
 * lib/data/blog.ts, which keep their root-level URLs (/{slug}).
 */

// = REVALIDATE in lib/clarion-blog.ts; a route segment config must be a literal.
export const revalidate = 300;

export const metadata: Metadata = {
  title: "Addiction Recovery Blog",
  description:
    "Helpful insights on addiction, mental health, treatment options, and life in recovery — written to support individuals and families across Los Angeles.",
  ...pageMeta({ path: "/blog", title: "Addiction Recovery Blog", description: "Helpful insights on addiction, mental health, treatment options, and life in recovery — written to support individuals and families across Los Angeles." }),
};

export default async function BlogIndex() {
  const { ok, posts } = await getClarionFeed();
  return (
    <>
      <PageHero
        crumb="Blog"
        eyebrow="Wellness LA Blog"
        title="Insights for your recovery journey"
        intro="Our blog brings together helpful insights on addiction, mental health, treatment options, and life in recovery — written to support individuals and families across Los Angeles as they navigate healing with clarity and confidence."
      />

      {/* Latest posts — authored in Clarion, rendered here (lib/clarion-blog.ts). */}
      <section aria-labelledby="latest-articles">
        <Container className="py-14 lg:py-20">
          <h2 id="latest-articles" className="sr-only">
            Latest articles
          </h2>
          {posts.length > 0 ? (
            <ul className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((post, i) => {
                const date = displayDate(post.published_at);
                return (
                  <li key={post.slug} className="flex">
                    <Link
                      href={postPath(post.slug)}
                      className="group flex flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition-all hover:-translate-y-1 hover:shadow-soft"
                    >
                      {post.cover_image_url ? (
                        // Clarion draws covers at 1200x630; this box matches so
                        // object-cover trims nothing.
                        <div className="relative aspect-[1200/630] overflow-hidden bg-sand/40">
                          <Image
                            src={post.cover_image_url}
                            alt={coverAlt(post)}
                            fill
                            preload={i < 3}
                            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                      ) : null}
                      <div className="flex flex-1 flex-col p-6">
                        {date ? (
                          <p className="eyebrow mb-2 text-[0.65rem]">
                            <time dateTime={post.published_at ?? undefined}>{date}</time>
                          </p>
                        ) : null}
                        <h3 className="t-h3 text-ink group-hover:text-rose-dark">{post.title}</h3>
                        {post.excerpt ? (
                          <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted">{post.excerpt}</p>
                        ) : null}
                        <span className="mt-4 text-sm font-semibold text-rose-dark">Read article →</span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : !ok ? (
            // Clarion unreachable: say so rather than implying there are no posts.
            <div className="max-w-2xl">
              <p className="leading-relaxed text-muted">
                Our latest articles could not be loaded just now. Please try again in a few minutes, or call us
                and we will answer your question directly.
              </p>
              <div className="mt-5">
                <Button href={site.phoneHref} trackAs="blog-empty">
                  Call {site.phone}
                </Button>
              </div>
            </div>
          ) : null}
        </Container>
      </section>

      {/* Earlier articles from the original site, preserved alongside the new
          Clarion-managed posts. These still render at their root-level URLs. */}
      <section className="border-t border-line bg-sand/30">
        <Container className="py-14 lg:py-20">
          <div className="mb-8 max-w-2xl">
            <p className="eyebrow mb-3">From the archive</p>
            <h2 className="t-h2 text-ink">
              Earlier articles
            </h2>
            <p className="mt-3 leading-relaxed text-muted">
              A collection of guides and insights published on our previous site, kept here for anyone still finding them helpful.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {postsByDate.map((post) => (
              <Link
                key={post.slug}
                href={`/${post.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition-all hover:-translate-y-1 hover:shadow-soft"
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <Image
                    src={post.hero}
                    alt={post.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <p className="eyebrow mb-2 text-[0.65rem]">{post.displayDate}</p>
                  <h3 className="t-h3 text-ink group-hover:text-rose-dark">
                    {post.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted">{post.excerpt}</p>
                  <span className="mt-4 text-sm font-semibold text-rose-dark">Read article →</span>
                </div>
              </Link>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
