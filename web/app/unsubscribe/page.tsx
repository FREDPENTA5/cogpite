import type { Metadata } from 'next'
import UnsubscribeButton from './UnsubscribeButton'

export const metadata: Metadata = { title: 'Unsubscribe', robots: { index: false } }

export default function UnsubscribePage() {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-xl font-semibold mb-4">Weekly tender digest</h1>
      <UnsubscribeButton />
    </main>
  )
}
