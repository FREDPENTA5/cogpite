'use client'

import { useState } from 'react'
import { api } from '@/lib/api'

export default function ConfirmButton() {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')

  const stop = async () => {
    const token = new URLSearchParams(window.location.search).get('token')
    if (!token) return setState('error')
    setState('sending')
    try {
      await api.confirmDigest(token)
      setState('done')
    } catch {
      setState('error')
    }
  }

  if (state === 'done') return <p role="status">You&apos;re confirmed. The digest arrives on Mondays.</p>

  return (
    <>
      <button onClick={stop} disabled={state === 'sending'} className="rounded-lg bg-black px-5 py-2.5 text-sm font-medium text-white">
        {state === 'sending' ? 'Confirming...' : 'Confirm'}
      </button>
      {state === 'error' && <p className="mt-3 text-sm text-red-600">That did not work. Open the link from your email again.</p>}
    </>
  )
}
