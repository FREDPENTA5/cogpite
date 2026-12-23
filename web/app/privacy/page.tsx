import type { Metadata } from 'next'
import LegalPage from '@/components/site/LegalPage'
import { SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Privacy Policy — Data Protection & Security',
  description: 'How Cogpite collects, uses, shares and protects personal data, and the rights you have under the Uganda Data Protection and Privacy Act, 2019.',
  alternates: { canonical: '/privacy' },
}

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      path="/privacy"
      updated="2026-12-08"
      intro={`This policy explains how Cogpite ("we", "us") handles personal data when you visit cogpite.com or use the Cogpite platform. We are based in ${SITE.city}, ${SITE.country}, and we process personal data in line with the Data Protection and Privacy Act, 2019 of Uganda and its regulations.`}
      sections={[
        {
          heading: 'Who is responsible',
          body: [`Cogpite is the data controller for the personal data described here. Questions or requests go to ${SITE.email}.`],
        },
        {
          heading: 'What we collect',
          body: [
            [
              'Account details: your name, work email, password (stored only in hashed form) and workspace name, plus the colleagues you invite.',
              'Product activity: searches, filters, alert rules, saved tenders, notifications and settings, so the service works the way you set it up.',
              'Billing details: your plan, payment status and (when paying by mobile money) the phone number used to approve the prompt. Card payments are processed by Bachs and Uganda mobile money payments are processed by MarzPay; we do not receive or store full card numbers or Mobile Money PINs.',
              'Messages: what you send us by email, including demo requests.',
              'Technical data: IP address, browser, device and server logs recorded by our hosting providers for security and troubleshooting.',
              'Website usage: the pages you view, your approximate location and your device and browser type, collected by Google Analytics and Amplitude to understand how the site is used.',
            ],
            'Tender information on Cogpite comes from public procurement notices. Some notices name contact officers at public bodies; we show that information only as it was published.',
          ],
        },
        {
          heading: 'Cookies',
          body: [
            'We use a session cookie to keep you signed in to your workspace. It expires after 30 days or when you sign out.',
            'Our website also uses Google Analytics and Amplitude cookies to count visits and see which pages are read. They do not identify you by name. You can block them in your browser settings or with Google\'s opt-out browser add-on. We do not use advertising cookies.',
          ],
        },
        {
          heading: 'How we use personal data',
          body: [
            [
              'To create and run your account and workspace (performance of our contract with you).',
              'To find, score and send you tenders that match your alert rules (performance of contract).',
              'To bill you and keep financial records (contract and legal obligation).',
              'To answer support requests and demo requests (contract or your consent).',
              'To keep the service secure, prevent abuse and improve it (our legitimate interests).',
              'To send product updates; you can opt out at any time (consent).',
            ],
          ],
        },
        {
          heading: 'Who we share it with',
          body: [
            'We do not sell personal data. We share it only with service providers that help us run Cogpite, under contracts that limit their use of it:',
            [
              'Vercel (website hosting)',
              'Google (website analytics)',
              'Amplitude (website analytics)',
              'Render (application servers)',
              'Supabase (database hosting)',
              'Bachs (card payments)',
              'MarzPay (Uganda Mobile Money payments — MTN MoMo and Airtel Money)',
              'Anthropic (AI analysis of tender documents; we send tender text, not your account details)',
              'Our email delivery provider (alerts and account emails)',
            ],
            'We may also disclose data where the law requires it, or to protect our rights and users.',
          ],
        },
        {
          heading: 'International transfers',
          body: [
            'Some of these providers store or process data outside Uganda, for example in the European Union or the United States. Where that happens we rely on the provider\'s contractual and security commitments to protect it to a standard comparable with Ugandan law.',
          ],
        },
        {
          heading: 'How long we keep it',
          body: [
            'We keep account data while your account is active. After you close your account we delete or anonymise your personal data within a reasonable period, except records we must keep by law, such as billing records.',
          ],
        },
        {
          heading: 'Your rights',
          body: [
            'Under the Data Protection and Privacy Act, 2019 you can ask to access the personal data we hold about you, correct it, delete it, object to or restrict certain processing, and withdraw consent you have given. Email us to make a request; we may need to confirm your identity first.',
            'If you are not satisfied with our response, you can complain to the Personal Data Protection Office of Uganda.',
          ],
        },
        {
          heading: 'Security',
          body: [
            'We use encrypted connections (HTTPS), hashed passwords and access controls on our systems and providers. No system is perfectly secure, so please use a strong, unique password and tell us straight away if you suspect misuse of your account.',
          ],
        },
        {
          heading: 'Children',
          body: ['Cogpite is a business service and is not meant for anyone under 18. We do not knowingly collect data from children.'],
        },
        {
          heading: 'Changes',
          body: ['We will post any changes here and update the date above. If a change is significant we will also tell account owners by email.'],
        },
      ]}
    />
  )
}
