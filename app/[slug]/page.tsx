import type { Metadata } from "next";
import { blogPostTitle, pageMeta } from "@/lib/seo";
import { notFound } from "next/navigation";
import { BlogPostView } from "@/components/BlogPostView";
import { getPost, postSlugs } from "@/lib/data/blog";

// Root-level blog post URLs, preserved 1:1 from the original WordPress site.
export function generateStaticParams() {
  return postSlugs.map((slug) => ({ slug }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  // metaTitle when set, else the H1; brand only within 60 chars (ClickUp
  // 1dfjb8tm5yn). One string for <title>, og:title and twitter:title.
  const title = blogPostTitle(post.title, post.metaTitle);
  const description = post.metaDescription ?? post.excerpt;
  return {
    title: { absolute: title },
    description,
    // The layout's twitter title is the bare site name on every page.
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [post.hero],
    },
    ...pageMeta({
      path: `/${slug}`,
      title,
      description,
      type: "article",
      image: { url: post.hero, alt: post.title },
      publishedTime: post.date,
    }),
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  return <BlogPostView post={post} />;
}
