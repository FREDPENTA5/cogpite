#!/usr/bin/env node
// Push every URL from https://cogpite.com/sitemap.xml to IndexNow
// (Bing, ChatGPT Search, Copilot, DuckDuckGo, Yandex, Seznam, Naver, Yep).

const HOST = 'cogpite.com'
const KEY = '0c6a320a90ab0ddbeee0cbec3300332b'
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`
const SITEMAP_URL = `https://${HOST}/sitemap.xml`

async function main() {
  const res = await fetch(SITEMAP_URL)
  if (!res.ok) throw new Error(`Failed to fetch sitemap: ${res.status}`)
  const xml = await res.text()
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].trim()).filter(Boolean)
  if (urls.length === 0) throw new Error('No URLs found in sitemap.xml')

  const payload = {
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList: urls,
  }

  const push = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  })

  console.log(`IndexNow status: ${push.status} (${urls.length} URLs submitted)`)
  if (!push.ok && push.status !== 202) {
    const body = await push.text()
    throw new Error(`IndexNow error ${push.status}: ${body}`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
