'use client'

import { Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { classroomDestination } from '@/lib/classroom'

type Props = { href: '/login' | '/signup'; children: string }

function DestinationLink({ href, children }: Props) {
  const next = classroomDestination(useSearchParams().get('next'))
  const target = next ? `${href}?next=${encodeURIComponent(next)}` : href
  return <Link href={target} className="underline">{children}</Link>
}

export function AuthSwitch(props: Props) {
  return <Suspense fallback={props.children}><DestinationLink {...props} /></Suspense>
}

export function authDestination() {
  return classroomDestination(new URLSearchParams(window.location.search).get('next')) ?? '/dashboard'
}
