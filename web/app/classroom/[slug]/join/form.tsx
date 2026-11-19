'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { joinClassroom } from '@/app/classroom/join/actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function JoinForm({ slug }: { slug: string }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      const result = await joinClassroom(code, slug)
      if (result.error) { setError(result.error); return }
      router.push(`/classroom/${result.slug}`)
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div>
        <Label htmlFor="code">Join code</Label>
        <Input
          id="code"
          value={code}
          onChange={e => setCode(e.target.value.toUpperCase())}
          placeholder="ABC123"
          maxLength={12}
          className="mt-1 font-mono text-center text-lg tracking-widest uppercase"
          autoFocus
          required
        />
      </div>
      {error && (
        <p className="text-sm text-red-500 text-center">{error}</p>
      )}
      <Button type="submit" disabled={!code.trim() || isPending} className="w-full">
        {isPending ? 'Joining…' : 'Join classroom'}
      </Button>
    </form>
  )
}
