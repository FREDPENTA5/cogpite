import CountryPage, { countryMetadata } from '@/components/site/CountryPage'

export const revalidate = 3600

export const metadata = countryMetadata('tanzania')

export default function Page() {
  return <CountryPage slug="tanzania" />
}
