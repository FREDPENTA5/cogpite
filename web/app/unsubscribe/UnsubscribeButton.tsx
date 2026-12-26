'use client'

import { useState } from 'react'
import { api } from '@/lib/api'

export default function UnsubscribeButton() {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')

  const stop = async () => {
    const token = new URLSearchParams(window.location.search).get('token')
    if (!token) return setState('error')
    setState('sending')
    try {
      await api.unsubscribeDigest(token)
      setState('done')
    } catch {
      setState('error')
    }
  }

  if (state === 'done') return <p role="status">You&apos;re unsubscribed. You won&apos;t get the digest again.</p>

  return (
    <>
      <button onClick={stop} disabled={state === 'sending'} className="rounded-lg bg-black px-5 py-2.5 text-sm font-medium text-white">
        {state === 'sending' ? 'Unsubscribing...' : 'Unsubscribe'}
      </button>
      {state === 'error' && <p className="mt-3 text-sm text-red-600">That did not work. Open the link from your email again.</p>}
    </>
  )
}
