import type { Metadata } from 'next'
import LegalPage from '@/components/site/LegalPage'
import { SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Terms of Service — Accounts, Plans & Billing',
  description: 'The terms that apply when you use Cogpite: accounts, plans and billing, acceptable use, how tender information should be relied on, and liability.',
  alternates: { canonical: '/terms' },
}

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      path="/terms"
      updated="2026-12-06"
      intro={`These terms govern your use of cogpite.com and the Cogpite platform. By creating an account or using the service you agree to them on behalf of yourself and the organisation you represent. Questions go to ${SITE.email}.`}
      sections={[
        {
          heading: 'The service',
          body: [
            'Cogpite collects public procurement notices from East African and donor sources, analyses tender documents with software including AI, and lets your team search, save and receive alerts about tenders.',
          ],
        },
        {
          heading: 'Accounts and workspaces',
          body: [
            [
              'Give accurate information when you sign up and keep it up to date.',
              'Keep your password private. You are responsible for activity under your account.',
              'The workspace owner is responsible for the members they invite and for their use of the service.',
            ],
          ],
        },
        {
          heading: 'Plans and billing',
          body: [
            'Local Scout costs $99 per month and Enterprise Hunter costs $499 per month. Card payments are billed monthly in US dollars through Bachs; Uganda Mobile Money payments (MTN MoMo and Airtel Money) are billed in Ugandan shillings for 30-day periods through MarzPay. Plan limits are listed on the pricing page.',
            [
              'Subscriptions renew automatically each month until cancelled.',
              'You can cancel at any time from the billing page; the plan stays active until the end of the period you have paid for.',
              'Fees already paid are not refunded for partial months, except where the law requires it.',
              'We will give at least 30 days notice by email before changing the price of your plan.',
            ],
          ],
        },
        {
          heading: 'Tender information: check the source',
          body: [
            'Tender notices come from third-party public sources that can be incomplete, delayed or changed after publication. AI-extracted details such as budgets, technology stacks, scores and summaries can contain mistakes. Before you decide to bid, and before you submit, always confirm the deadline, requirements and documents against the official notice and bidding document from the procuring entity.',
            'Cogpite does not guarantee that you will find every tender or win any contract, and our guides are general information, not legal or procurement advice.',
          ],
        },
        {
          heading: 'Acceptable use',
          body: [
            'You agree not to:',
            [
              'resell, republish in bulk or redistribute data from Cogpite outside your organisation;',
              'scrape the service or access it by automated means other than the API included in your plan;',
              'share accounts beyond the seats in your plan;',
              'use the service for anything unlawful, or try to break, overload or bypass its security.',
            ],
          ],
        },
        {
          heading: 'Your data',
          body: [
            'You keep ownership of the data you put into Cogpite, such as alert rules, notes and saved lists. You give us permission to process it to provide the service, as described in our privacy policy.',
          ],
        },
        {
          heading: 'Our property',
          body: [
            'The Cogpite software, design, brand and our own written content belong to Cogpite. Public tender information remains subject to the terms of its original publishers.',
          ],
        },
        {
          heading: 'Availability and changes',
          body: [
            'We work to keep Cogpite available and accurate but do not promise uninterrupted service. We may improve or change features; if we remove something central to your plan we will tell you in advance.',
          ],
        },
        {
          heading: 'Liability',
          body: [
            'To the extent the law allows, Cogpite is not liable for indirect or consequential losses, including lost profits or lost contracts, and our total liability for any claim is limited to the fees you paid us in the 12 months before the claim arose.',
          ],
        },
        {
          heading: 'Suspension and termination',
          body: [
            'You can close your account at any time. We may suspend or close an account that breaches these terms or does not pay, after notice where reasonable.',
          ],
        },
        {
          heading: 'Governing law',
          body: ['These terms are governed by the laws of Uganda, and the courts of Uganda have jurisdiction over any dispute.'],
        },
        {
          heading: 'Changes to these terms',
          body: ['We will post changes here and update the date above, and tell account owners by email about significant changes.'],
        },
      ]}
    />
  )
}
