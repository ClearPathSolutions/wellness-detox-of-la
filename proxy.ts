import { NextResponse, type NextRequest } from "next/server";

/**
 * Clarion blog posts used to live at /blog?post={slug}, inside Clarion's
 * browser embed. Each now has its own page at /blog/{slug} (ClickUp
 * 1dfjb8ttqkx), and the old addresses are already shared and saved, so they
 * move permanently, in one hop.
 *
 * Here rather than in next.config.ts: a config redirect copies the query string
 * onto the destination, which would send /blog?post=x to /blog/x?post=x.
 *
 * /blog/?post=x first gets Next's own trailing-slash 308 to /blog?post=x
 * (trailingSlash: false runs before proxy), then this 301.
 *
 * The matcher keeps this off every other request.
 */
export default function proxy(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("post");
  if (slug === null) return NextResponse.next();

  const target = request.nextUrl.clone();
  target.search = "";
  target.pathname = /^[a-z0-9][a-z0-9-]{0,199}$/.test(slug) ? `/blog/${slug}` : "/blog";
  return NextResponse.redirect(target, 301);
}

export const config = {
  matcher: ["/blog"],
};
