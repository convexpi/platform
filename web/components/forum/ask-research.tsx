'use client'

import dynamic from 'next/dynamic'
import { useState } from 'react'
import { MessageSquarePlus } from 'lucide-react'
import type { QuestionSource } from '@/lib/research-question'

const Editor = dynamic(() => import('./question-editor'), {
  ssr: false,
  loading: () => <span className="text-xs" role="status">Opening question…</span>,
})

export function AskResearch({ label, ...source }: QuestionSource & { label: string }) {
  const [selected, setSelected] = useState<QuestionSource | null>(null)
  return <>
    <button type="button" onClick={() => setSelected(source)}
      className="inline-flex items-center gap-2 rounded-lg bg-teal-800 px-3.5 py-2.5 text-sm leading-5 font-medium text-white hover:bg-teal-900">
      <MessageSquarePlus size={16} aria-hidden/>{label}
    </button>
    {selected && <Editor source={selected} dismiss={() => setSelected(null)}/>}
  </>
}

export function ResumeQuestion({ path, token }: { path: string; token: string }) {
  return <Editor source={{path}} token={token}/>
}
