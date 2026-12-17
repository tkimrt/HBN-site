import { revalidatePath } from "next/cache";

/**
 * On-demand cache purging for the admin.
 *
 * Several public surfaces are cached, so publishing through /admin has to
 * purge them or an editor sees no change and assumes the save failed. The
 * time-based `revalidate` on those pages is only a backstop for when this
 * does not run (a crash mid-request, say).
 */

/** Call after an article is saved or deleted. */
export function revalidateArticle(slug?: string): void {
  revalidatePath("/");              // homepage insight cards
  revalidatePath("/articles");      // the index
  revalidatePath("/sitemap.xml");   // the sitemap lists every published article
  if (slug) revalidatePath(`/articles/${slug}`);
}

/** Call after an event is saved or deleted. */
export function revalidateEvent(): void {
  revalidatePath("/");              // the homepage shows the next event
}
