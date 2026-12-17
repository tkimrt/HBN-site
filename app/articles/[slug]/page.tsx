import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowIcon, AuthorCredit, PageShell } from "../../components";
import { SITE_ORIGIN } from "../../layout";
import { Markdown, excerpt } from "../../markdown";
import { formatArticleDate, getArticle, listArticles } from "../../../lib/articles";

type Params = { params: Promise<{ slug: string }> };

/**
 * Article pages are the usual landing point from search, so they are cached
 * rather than rendered per request. /admin purges the affected page on save;
 * this interval is the backstop.
 *
 * generateStaticParams is what actually enables the caching: without a known
 * set of params a dynamic segment renders per request and `revalidate` has
 * nothing to attach to. Anything published after the build is not in this
 * list, so it renders on demand and is cached from then on.
 */
export const revalidate = 600;

export async function generateStaticParams() {
  try {
    const articles = await listArticles();
    return articles.filter((a) => a.published).map((a) => ({ slug: a.slug }));
  } catch {
    // No database at build time: fall back to rendering every article on
    // demand rather than failing the build.
    return [];
  }
}

export async function generateMetadata({ params }: Params) {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) return { title: "Article not found" };
  return {
    title: article.title,
    description: article.kicker || excerpt(article.body),
    alternates: { canonical: `/articles/${article.slug}` },
    openGraph: { title: article.title, description: article.kicker, images: [article.cover] },
  };
}

export default async function ArticlePage({ params }: Params) {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) notFound();

  const related = (await listArticles())
    .filter((a) => a.slug !== article.slug)
    .sort((a, b) => Number(b.category === article.category) - Number(a.category === article.category))
    .slice(0, 3);

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.kicker || excerpt(article.body),
    author: { "@type": "Person", name: article.author },
    publisher: {
      "@type": "Organization",
      name: "Home Builders Network",
      logo: { "@type": "ImageObject", url: `${SITE_ORIGIN}/brand/hbn-logo.png` },
    },
    ...(article.date ? { datePublished: article.date } : {}),
    ...(article.cover ? { image: new URL(article.cover, SITE_ORIGIN).toString() } : {}),
    articleSection: article.category,
    mainEntityOfPage: `${SITE_ORIGIN}/articles/${article.slug}`,
  };

  return <PageShell>
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
    />
    <article className="article-page">
      <header className="article-head">
        <Link className="article-back" href="/articles">← All insights</Link>
        <p className="tag">{article.category}</p>
        <h1>{article.title}</h1>
        {article.kicker && <p className="article-standfirst">{article.kicker}</p>}
        <div className="article-meta">
          <span><AuthorCredit author={article.author} /></span>
          {article.date && <span>{formatArticleDate(article.date)}</span>}
          <span>{article.minutes} min read</span>
        </div>
      </header>

      <div className="article-body">
        <Markdown body={article.body} />
      </div>
    </article>

    {related.length > 0 && (
      <section className="related-section">
        <div className="insights-head">
          <div><p className="eyebrow">Keep reading</p><h2>More insights.</h2></div>
        </div>
        <div className="article-grid">
          {related.map((post, i) => (
            <Link href={`/articles/${post.slug}`} className="article-card" key={post.slug}>
              {post.cover
                ? <div className="article-card-cover"><img src={post.cover} alt="" /></div>
                : <span className="article-card-index">0{i + 1}</span>}
              <p className="tag">{post.category}</p>
              <h3>{post.title}</h3>
              <p>{post.kicker || excerpt(post.body, 130)}</p>
              <span className="read-more">Read article <ArrowIcon /></span>
            </Link>
          ))}
        </div>
      </section>
    )}
  </PageShell>;
}
