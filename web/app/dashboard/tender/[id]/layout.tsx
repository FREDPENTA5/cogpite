import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Tender Opportunity',
  description:
    'View full East African tender scope, estimated budget, extracted requirements, and official procurement notice on Cogpite.',
  openGraph: {
    type: 'website',
    siteName: 'Cogpite',
    title: 'Tender Opportunity | Cogpite',
    description:
      'View full East African tender scope, estimated budget, extracted requirements, and official procurement notice on Cogpite.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Cogpite | AI Tender & RFP Intelligence Platform',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Tender Opportunity | Cogpite',
    description:
      'View full East African tender scope, estimated budget, extracted requirements, and official procurement notice on Cogpite.',
    images: ['/og-image.png'],
  },
};

export default function TenderDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
