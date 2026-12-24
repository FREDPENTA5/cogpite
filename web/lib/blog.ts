import fs from 'fs'
import path from 'path'
import { Marked } from 'marked'

// Blog posts live as markdown files in web/content/blog/<slug>.md.
// To publish a new post, add a file there with the same frontmatter
// fields as the others. The sitemap, RSS feed and blog index pick it up.

export type Post = {
  slug: string
  title: string
  description: string
  keyword: string
  author: string
  published: string
  updated: string
  html: string
  headings: { id: string; text: string }[]
  faqs: { question: string; answer: string }[]
  minutes: number
}

function contentDir() {
  const candidates = [
    path.join(process.cwd(), 'content', 'blog'),
    path.join(process.cwd(), 'web', 'content', 'blog'),
  ]
  return candidates.find((d) => fs.existsSync(d)) ?? candidates[0]
}

function parseFrontmatter(src: string) {
  const normalized = src.replace(/\r\n/g, '\n')
  const m = normalized.match(/^---\n([\s\S]*?)\n---\n?/)
  const data: Record<string, string> = {}
  if (!m) return { data, body: normalized }
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*"?(.*?)"?\s*$/)
    if (kv) data[kv[1]] = kv[2].replace(/\\"/g, '"')
  }
  return { data, body: normalized.slice(m[0].length) }
}

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z]+;/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 80)

const stripTags = (s: string) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()

function render(body: string) {
  const headings: Post['headings'] = []
  const marked = new Marked({ gfm: true })
  marked.use({
    renderer: {
      heading(text: string, level: number) {
        const id = slugify(text)
        if (level === 2) headings.push({ id, text: stripTags(text) })
        return `<h${level} id="${id}">${text}</h${level}>\n`
      },
      link(href: string, title: string | null | undefined, text: string) {
        const external = /^https?:\/\//.test(href) && !href.startsWith('https://cogpite.com')
        const t = title ? ` title="${title}"` : ''
        const rel = external ? ' target="_blank" rel="noopener"' : ''
        return `<a href="${href}"${t}${rel}>${text}</a>`
      },
      table(header: string, body: string) {
        return `<div class="table-wrap"><table><thead>${header}</thead><tbody>${body}</tbody></table></div>\n`
      },
    },
  })
  const html = marked.parse(body) as string
  return { html, headings }
}

// "## Frequently asked questions" followed by "### Question?" blocks
// becomes FAQPage structured data.
function extractFaqs(html: string) {
  const start = html.search(/<h2 id="frequently-asked-questions">/)
  if (start < 0) return []
  const rest = html.slice(start)
  const end = rest.slice(5).search(/<h2 /)
  const section = end < 0 ? rest : rest.slice(0, end + 5)
  const parts = section.split(/<h3 [^>]*>/).slice(1)
  return parts
    .map((p) => {
      const [q, a] = p.split('</h3>')
      return { question: stripTags(q), answer: stripTags(a ?? '') }
    })
    .filter((f) => f.question && f.answer)
}

let cache: Post[] | null = null

export function getAllPosts(): Post[] {
  if (cache) return cache
  const dir = contentDir()
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.md')) : []
  cache = files
    .map((file) => {
      const { data, body } = parseFrontmatter(fs.readFileSync(path.join(dir, file), 'utf8'))
      const { html, headings } = render(body)
      const words = stripTags(html).split(' ').length
      return {
        slug: file.replace(/\.md$/, ''),
        title: data.title ?? file,
        description: data.description ?? '',
        keyword: data.keyword ?? '',
        author: data.author ?? 'Fred Mutabazi',
        published: data.published ?? '2026-12-05',
        updated: data.updated ?? data.published ?? '2026-12-05',
        html,
        headings,
        faqs: extractFaqs(html),
        minutes: Math.max(1, Math.round(words / 230)),
      }
    })
    .sort((a, b) => (a.published < b.published ? 1 : a.published > b.published ? -1 : a.title.localeCompare(b.title)))
  return cache
}

export const getPost = (slug: string) => getAllPosts().find((p) => p.slug === slug)

export const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
