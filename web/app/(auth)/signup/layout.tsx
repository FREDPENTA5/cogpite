import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Create your account',
  description: 'Create a Cogpite account and start receiving government and donor ICT tenders from Uganda, Kenya, Rwanda and Tanzania that match your firm.',
  alternates: { canonical: '/signup' },
  robots: { index: false, follow: true },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
