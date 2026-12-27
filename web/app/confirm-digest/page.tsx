import type { Metadata } from 'next'
import ConfirmButton from './ConfirmButton'

export const metadata: Metadata = { title: 'Confirm digest', robots: { index: false } }

export default function ConfirmDigestPage() {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-xl font-semibold mb-4">Weekly tender digest</h1>
      <ConfirmButton />
    </main>
  )
}
