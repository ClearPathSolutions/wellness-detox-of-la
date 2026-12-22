import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CtaBanner } from "@/components/blocks";
import { ArrowRight, Breadcrumb, Button, Container, READING_WIDTH, type Crumb } from "@/components/ui";
import {
  absoluteImage,
  coverAlt,
  displayDate,
  getClarionFeed,
  getClarionPost,
  hasReferences,
  internalPath,
  postDescription,
  postJsonLd,
  postPath,
  postTitle,
  postUrl,
  processBody,
  reviewerOnSite,
} from "@/lib/clarion-blog";
import { editorialPolicyServed, EDITORIAL_POLICY_PATH } from "@/lib/editorial";
import { pageMeta } from "@/lib/seo";

/**
 * One Clarion blog post at /blog/{slug}, rendered on the server so the article,
 * its title, description, canonical and structured data are all in the first
 * response (ClickUp 1dfjb8ttqkx; ported from The Ohio Recovery Collective).
 *
 * Posts are written and published in Clarion. A slug published after the last
 * deploy is rendered on first request (dynamicParams) and every page refreshes
 * at most five minutes after Clarion changes it (revalidate).
 *
 * The archive posts from the WordPress site are not here: they keep their
 * root-level URLs (/{slug}, app/[slug]).
 */

export const dynamicParams = true;
// = REVALIDATE in lib/clarion-blog.ts; a route segment config must be a literal.
export const revalidate = 300;

type Params = { slug: string };

export async function generateStaticParams(): Promise<Params[]> {
  const { posts } = await getClarionFeed();
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getClarionPost(slug);
  if (!post) return {};
  // Clarion's SEO title as written: `absolute` keeps the layout's
  // "%s | Wellness Detox of LA" template from adding the brand again.
  const title = postTitle(post);
  const description = postDescription(post);
  const image = post.cover_image_url ? absoluteImage(post.cover_image_url) : undefined;
  const base = pageMeta({
    path: postPath(post.slug),
    title,
    description,
    type: "article",
    image: image ? { url: image, alt: coverAlt(post), width: 1200, height: 630 } : undefined,
    publishedTime: post.published_at ?? undefined,
  });
  return {
    title: { absolute: title },
    description,
    ...base,
    alternates: { canonical: postUrl(post.slug) },
    openGraph: {
      ...base.openGraph,
      url: postUrl(post.slug),
      ...(post.author_name ? { authors: [post.author_name] } : {}),
    },
    robots: { index: true, follow: true },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function ClarionPostPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const post = await getClarionPost(slug);
  if (!post) notFound();

  const { posts: feed } = await getClarionFeed();
  // The next posts after this one (wrapping), so every post is linked from
  // other posts and not only from the index.
  const at = feed.findIndex((p) => p.slug === post.slug);
  const more = [1, 2, 3]
    .map((n) => feed[((at < 0 ? -1 : at) + n + feed.length) % feed.length])
    .filter((p, i, all) => p && p.slug !== post.slug && all.findIndex((q) => q?.slug === p.slug) === i);

  const date = displayDate(post.published_at);
  const reviewer = post.medically_reviewed_by?.trim();
  const reviewerName = reviewer
    ? `${reviewer}${post.medically_reviewed_by_credentials ? `, ${post.medically_reviewed_by_credentials}` : ""}`
    : null;
  const onSite = reviewerOnSite(post);
  const reviewerHref =
    onSite?.bioPath ??
    (post.medically_reviewed_by_url
      ? internalPath(post.medically_reviewed_by_url) ?? post.medically_reviewed_by_url
      : null);

  const services = (post.service_page_links ?? [])
    .filter((l): l is { label?: string; url: string } => typeof l?.url === "string" && l.url.length > 0)
    .map((l) => ({ label: l.label?.trim() || l.url, href: internalPath(l.url) ?? l.url }));

  const insurance = post.cta_config?.insurance_verification_url
    ? internalPath(post.cta_config.insurance_verification_url) ?? post.cta_config.insurance_verification_url
    : null;
  const assessment = post.cta_config?.self_assessment_url
    ? internalPath(post.cta_config.self_assessment_url) ?? post.cta_config.self_assessment_url
    : null;
  const withFor = (href: string, who: string) => `${href}${href.includes("?") ? "&" : "?"}for=${who}`;

  const sources = hasReferences(post.body_html)
    ? []
    : (post.sources ?? []).filter((s) => s?.citation || s?.url);

  const jsonLd = postJsonLd(post);
  const crumbs: Crumb[] = [
    { label: "Home", href: "/" },
    { label: "Blog", href: "/blog" },
    { label: post.title },
  ];

  return (
    <>
      {jsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      ) : null}

      <article>
        <Container className="pt-10 lg:pt-14">
          <div className={`mx-auto ${READING_WIDTH}`}>
            <Breadcrumb items={crumbs} />
            <div>
              {date ? (
                <p className="eyebrow mb-3">
                  <time dateTime={post.published_at ?? undefined}>{date}</time>
                </p>
              ) : null}
              <h1 className="t-h1 text-ink">{post.title}</h1>
              <div className="article-byline">
                {post.author_name ? <p className="byline-line">Written by {post.author_name}</p> : null}
                {reviewerName ? (
                  <p className="byline-line">
                    Medically reviewed by{" "}
                    {reviewerHref ? (
                      reviewerHref.startsWith("/") ? (
                        <Link href={reviewerHref}>{reviewerName}</Link>
                      ) : (
                        <a href={reviewerHref} target="_blank" rel="noopener noreferrer">
                          {reviewerName}
                        </a>
                      )
                    ) : (
                      reviewerName
                    )}
                  </p>
                ) : null}
                {editorialPolicyServed ? (
                  <p className="byline-meta">
                    <Link href={EDITORIAL_POLICY_PATH}>Editorial policy</Link>
                  </p>
                ) : null}
              </div>
              {post.excerpt ? <p className="t-lead mt-5 text-muted">{post.excerpt}</p> : null}
            </div>
            {post.cover_image_url ? (
              <div className="relative mt-9 aspect-[1200/630] overflow-hidden rounded-[1.75rem] bg-sand/40 shadow-soft">
                <Image
                  src={post.cover_image_url}
                  alt={coverAlt(post)}
                  fill
                  preload
                  fetchPriority="high"
                  sizes="(max-width: 1024px) 100vw, 768px"
                  className="object-cover"
                />
              </div>
            ) : null}
          </div>
        </Container>

        <Container className="py-12 lg:py-20">
          <div className={`mx-auto ${READING_WIDTH}`}>
            <div className="min-w-0">
              {/* Clarion's body HTML, sanitised and rewritten by processBody(). */}
              <div
                className="prose measure clarion-article"
                dangerouslySetInnerHTML={{ __html: processBody(post.body_html) }}
              />

              {sources.length > 0 ? (
                <section aria-labelledby="sources" className="prose measure clarion-article mt-12">
                  <h2 id="sources">Sources</h2>
                  <ol>
                    {sources.map((s, i) => (
                      <li key={i}>
                        {s.url ? (
                          <a href={s.url} target="_blank" rel="noopener noreferrer">
                            {(s.citation ?? s.url).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}
                          </a>
                        ) : (
                          s.citation?.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
                        )}
                      </li>
                    ))}
                  </ol>
                </section>
              ) : null}

              {insurance ? (
                <div className="measure mt-12 rounded-[1.5rem] border border-line bg-rose-soft p-6 text-center sm:p-8">
                  <p className="font-display text-xl font-semibold text-ink">Find out what your insurance covers.</p>
                  <div className="mt-5 flex justify-center">
                    <Button href={insurance}>Verify your insurance</Button>
                  </div>
                </div>
              ) : null}

              {assessment ? (
                <div
                  className={`measure ${insurance ? "mt-4" : "mt-12"} rounded-[1.5rem] border border-line bg-rose-soft p-6 text-center sm:p-8`}
                >
                  <p className="font-display text-xl font-semibold text-ink">
                    Are you seeking help for yourself or a loved one?
                  </p>
                  <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
                    <Button href={withFor(assessment, "self")}>Myself</Button>
                    <Button href={withFor(assessment, "loved_one")} variant="outline">
                      A loved one
                    </Button>
                  </div>
                </div>
              ) : null}

              {services.length > 0 ? (
                <nav aria-labelledby="related-services" className="measure mt-12 border-t border-line pt-8">
                  <h2 id="related-services" className="font-display text-xl font-semibold text-ink">
                    Related services
                  </h2>
                  <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
                    {services.map((s) => (
                      <li key={s.href}>
                        <Link href={s.href} className="font-display font-semibold text-rose-dark hover:underline">
                          {s.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              ) : null}

              {more.length > 0 ? (
                <nav aria-labelledby="more-articles" className="measure mt-12 border-t border-line pt-8">
                  <h2 id="more-articles" className="font-display text-xl font-semibold text-ink">
                    More articles
                  </h2>
                  <ul className="mt-4 space-y-2">
                    {more.map((p) => (
                      <li key={p.slug}>
                        <Link
                          href={postPath(p.slug)}
                          className="font-display font-semibold text-rose-dark hover:underline"
                        >
                          {p.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              ) : null}

              <div className="measure mt-12 border-t border-line pt-8">
                <Link href="/blog" className="inline-flex items-center gap-2 font-display font-semibold text-rose-dark">
                  <ArrowRight width={16} height={16} className="rotate-180" />
                  Back to all articles
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </article>

      <CtaBanner
        title="Ready to take the first step?"
        intro="Our admissions team is available 24/7 to answer your questions, verify insurance, and help you begin recovery."
      />
    </>
  );
}
