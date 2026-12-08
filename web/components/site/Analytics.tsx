import Script from 'next/script'
import { SITE } from '@/lib/site'

// The same Google Analytics 4 snippet kewicare.com uses. Next.js changes pages
// without reloading, and GA4's built-in page change tracking picks those up,
// so a plain config call is enough. Production only, so local work and preview
// builds do not add traffic.
export default function Analytics() {
  if (process.env.NODE_ENV !== 'production') return null
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${SITE.gaId}`} strategy="afterInteractive" />
      <Script id="ga4" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config","${SITE.gaId}",{site_brand:"cogpite"});`}
      </Script>
    </>
  )
}
