import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { tryCreateAdminClient } from '@/lib/supabase/admin'
import { NetworkFeed } from '@/components/network-feed'

export const metadata = { title: 'My activity feed — ConvexPi' }
export default async function ActivityPage({ searchParams }: { searchParams: Promise<{page?:string}> }) {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user) redirect('/login?next=/community/activity')
  const page = Math.max(1, Math.min(10000,Math.floor(Number((await searchParams).page)) || 1))
  const result = await tryCreateAdminClient()?.rpc('network_activity',{viewer:user.id}).range(20*(page-1),20*page)
  return <main className="max-w-3xl mx-auto py-10 px-4">
    <Link href="/" className="text-sm text-teal-800">← Research desk</Link>
    <h1 className="font-serif text-5xl my-3">My activity feed</h1>
    <p className="text-sm text-muted-foreground">Public work from researchers, questions and teams you follow. Only you see this selection.</p>
    <nav className="flex gap-4 text-sm font-medium text-teal-800 flex-wrap my-6">
      <Link href="/community">Find researchers →</Link><Link href="/teams">Replication teams →</Link><Link href="/forum?view=following">My questions →</Link>
    </nav>
    <div className="border bg-card rounded-xl px-5"><NetworkFeed rows={result?.data?.slice(0,20) ?? null}/></div>
    <div className="mt-5 flex gap-6 text-sm text-teal-800">
      {page>1 && <Link href={'/community/activity?page='+(page-1)}>← Newer activity</Link>}
      {result?.data?.length>20 && <Link href={'/community/activity?page='+(page+1)}>Older activity →</Link>}
    </div>
  </main>
}
