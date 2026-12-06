import CountryPage, { countryMetadata } from '@/components/site/CountryPage'

export const metadata = countryMetadata('kenya')

export default function Page() {
  return <CountryPage slug="kenya" />
}
