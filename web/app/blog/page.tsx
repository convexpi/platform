import Link from 'next/link'
import type { Metadata } from 'next'
import { ArrowRight, Download, Rss } from 'lucide-react'
import { articles, blogUrl, issueLabel, feedUrl, type Article } from '@/lib/blog'
import { Figure } from './figures'

export const metadata: Metadata = {
  title: 'The ConvexPi blog',
  description: 'Guided readings of recent finance papers and reproducible experiments from the ConvexPi research library.',
  alternates: { canonical: blogUrl, types: { 'application/rss+xml': feedUrl } },
}

function Line({ post }: { post: Article }) {
  const issue = issueLabel(post)
  return <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
    <span className="uppercase font-semibold tracking-widest text-teal-800">{post.category}</span>
    <time className="border-l pl-3 text-muted-foreground" dateTime={issue.date}>{issue.label}</time>
  </p>
}

export default function Blog() {
  const [lead, ...rest] = articles
  const groups = [
    { id: 'papers', label: lead.paper ? 'More paper walkthroughs' : 'Paper walkthroughs', posts: rest.filter(p => p.paper) },
    { id: 'experiments', label: 'From the research library', posts: rest.filter(p => !p.paper) },
  ]
  return <div className="mx-auto max-w-6xl px-5 py-10 sm:py-16">
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-brand-navy pb-6">
      <h1 className="font-serif text-5xl sm:text-7xl">The ConvexPi blog</h1>
      <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium">
        <Link className="hover:underline" href="/research#papers">Paper exercises →</Link>
        <a className="inline-flex items-center gap-2 hover:underline" href="/blog/paper-walkthroughs.pdf" download>
          <Download size={16} aria-hidden="true" /> Reading packet (PDF)
        </a>
        <a className="inline-flex items-center gap-2 hover:underline" href="/blog/feed.xml">
          <Rss size={16} aria-hidden="true" /> RSS feed
        </a>
      </div>
    </header>
    <article className="py-9 sm:py-12 border-b">
      <Link href={'/blog/' + lead.slug} className="group grid items-center gap-7 md:grid-cols-2 md:gap-12">
        <div>
          <Line post={lead} />
          <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl mt-4 text-balance group-hover:text-teal-800">{lead.title}</h2>
          <p className="mt-4 text-muted-foreground leading-relaxed sm:text-lg">{lead.summary}</p>
          <span className="mt-6 flex items-center gap-2 text-sm font-semibold">Read the article <ArrowRight size={17} /></span>
        </div>
        <Figure kind={lead.figure} preview />
      </Link>
    </article>
    {groups.map(group => group.posts.length > 0 && (
      <section key={group.id} aria-labelledby={group.id}>
        <h2 id={group.id} className="font-serif text-3xl mt-9">{group.label}</h2>
        <div className={'grid sm:grid-cols-2 gap-y-7 gap-x-10 py-6 ' + (group.posts.length === 3 ? 'lg:grid-cols-3' : '')}>
          {group.posts.map(post => <article key={post.slug}>
            <Link href={'/blog/' + post.slug} className="group block border-t pt-5">
              <Line post={post} />
              <h3 className="font-serif text-3xl sm:text-4xl mt-3 group-hover:text-teal-800">{post.title}</h3>
              <p className="mt-3 text-muted-foreground leading-relaxed">{post.summary}</p>
            </Link>
          </article>)}
        </div>
      </section>
    ))}
    <aside className="mt-6 flex flex-wrap justify-between items-center gap-3 rounded-lg bg-secondary px-6 py-5 text-sm">
      <p>Looking for strategy write-ups by community members?</p>
      <Link className="underline underline-offset-4 font-medium" href="/projects">Browse community projects →</Link>
    </aside>
  </div>
}
