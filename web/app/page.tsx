import type { Metadata } from 'next'
import LandingPage from '@/components/LandingPage'

export const metadata: Metadata = {
  title: { absolute: 'Cogpite | AI Tender Alerts for ICT Firms in East Africa' },
  description:
    'Cogpite finds government and donor ICT tenders in Uganda, Kenya, Rwanda and Tanzania, reads the documents with AI and alerts you to the ones your firm can win.',
  alternates: { canonical: '/' },
}

export default function Home() {
  return <LandingPage />
}
