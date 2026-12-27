import { ResearchActions } from '@/components/forum/interactions'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { articles, blogUrl, issueLabel, feedUrl } from '@/lib/blog'
import { Figure } from '../figures'

type Props = { params: Promise<{ slug: string }> }
export const generateStaticParams = () => articles.map(({ slug }) => ({ slug }))

async function getArticle({ params }: Props) {
  const { slug } = await params
  return articles.find(a => a.slug === slug) ?? notFound()
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const post = await getArticle(props)
  const url = blogUrl + '/' + post.slug
  return {
    title: post.title + ' — ConvexPi blog',
    description: post.summary,
    alternates: { canonical: url, types: { 'application/rss+xml': feedUrl } },
    openGraph: {
      type: 'article', title: post.title, description: post.summary, url,
      publishedTime: post.date, section: post.category,
    },
  }
}

export default async function Post(props: Props) {
  const post = await getArticle(props)
  const issue = issueLabel(post)
  return <article className="mx-auto max-w-3xl px-5 py-10 sm:py-14">
    <header>
      <Link className="text-sm hover:underline" href="/blog">← The ConvexPi blog</Link>
      <p className="mt-8 text-xs font-semibold uppercase tracking-widest text-teal-800">{post.category}</p>
      <h1 className="font-serif text-5xl sm:text-7xl mt-3 text-balance">{post.title}</h1>
      <p className="text-sm text-muted-foreground mt-5 border-b pb-5">
        ConvexPi · <time dateTime={issue.date}>{issue.label}</time>
      </p>
    </header>
    <ResearchActions path={'/blog/' + post.slug}
      evidence={post.paper ? [post.paper.title, post.paper.authors, post.paper.publication].join(' · ') : post.title}
      suggestion={post.paper ? 'Which assumption matters most for interpreting the paper’s result?' : undefined}/>
    {post.paper && <aside aria-label="Original paper" className="border-l-2 border-teal-700 pl-4 mt-6 text-sm leading-relaxed">
      <p className="text-muted-foreground">{post.paper.publication}</p>
      <a href={post.paper.url} className="block mt-1 font-semibold underline underline-offset-4 hover:text-teal-800">
        {post.paper.title} ↗
      </a>
      <p className="mt-1">{post.paper.authors}</p>
      <p className="mt-2 text-muted-foreground">{post.paper.guide}</p>
      {post.paper.companion && <a className="inline-block mt-2 underline underline-offset-4" href={post.paper.companion.href}>
        {post.paper.companion.label} ↗
      </a>}
    </aside>}
    <p className="text-xl sm:text-2xl leading-relaxed mt-7">{post.intro}</p>
    {post.sections.map(({ heading, paragraphs }, i) => <div key={heading}>
      <h2 className="mt-9 mb-4 text-3xl sm:text-4xl font-serif">{heading}</h2>
      {paragraphs.map(p => <p key={p} className="mb-5 leading-8 sm:text-lg sm:leading-8">{p}</p>)}
      {i === 0 && post.figure && <div className="my-8"><Figure kind={post.figure} source={'/blog/' + post.slug}/></div>}
    </div>)}
    <aside className="my-10 bg-brand-navy rounded-xl px-6 py-7 text-white">
      <h2 className="font-serif text-3xl">Try it yourself</h2>
      {post.links.map(link => <Link href={link.href} key={link.href}
        className="block mt-4 text-sm underline underline-offset-4 hover:text-teal-200">{link.label} →</Link>)}
    </aside>
    <nav aria-label="More articles" className="border-t pt-6">
      {articles.filter(a => a !== post).map(a => <Link key={a.slug} href={'/blog/' + a.slug}
        className="block mb-3 text-lg font-medium hover:text-teal-800">{a.title} →</Link>)}
    </nav>
  </article>
}
