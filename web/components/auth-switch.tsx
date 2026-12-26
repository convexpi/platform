'use client'

import { Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { loginDestination } from '@/lib/login-destination'

type Props = { href: '/login' | '/signup'; children: string }

function DestinationLink({ href, children }: Props) {
  const next = loginDestination(useSearchParams().get('next'))
  const target = next !== '/' ? `${href}?next=${encodeURIComponent(next)}` : href
  return <Link href={target} className="underline">{children}</Link>
}

export function AuthSwitch(props: Props) {
  return <Suspense fallback={props.children}><DestinationLink {...props} /></Suspense>
}

export function authDestination() {
  return loginDestination(new URLSearchParams(window.location.search).get('next'))
}
