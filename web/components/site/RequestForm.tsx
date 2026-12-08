'use client'

import { useState } from 'react'
import { SITE } from '@/lib/site'
import { track } from '@/lib/analytics'

// Opens the visitor's email app with the request filled in, addressed to
// the Cogpite inbox. Works without a backend; swap for an API call later.
export default function RequestForm({ subject, button }: { subject: string; button: string }) {
  const [f, setF] = useState({ name: '', company: '', email: '', country: 'Uganda', message: '' })
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((s) => ({ ...s, [k]: e.target.value }))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const body = [
      `Name: ${f.name}`,
      `Company: ${f.company}`,
      `Email: ${f.email}`,
      `Country: ${f.country}`,
      '',
      f.message,
    ].join('\n')
    // Counts a request when the form is sent. The email itself leaves from the
    // visitor's own mail app, so this is the intent to enquire, not a delivery.
    track('generate_lead', { form: subject, market: f.country, method: 'mailto' })
    window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent(`${subject}: ${f.company || f.name}`)}&body=${encodeURIComponent(body)}`
  }

  const input = 'w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-[15px] focus:outline-none focus:ring-2 focus:ring-[#6b8f71]/40 focus:border-[#6b8f71]'
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="block text-[13px] font-medium text-slate-700">
          Your name
          <input required value={f.name} onChange={set('name')} className={`${input} mt-1.5`} autoComplete="name" />
        </label>
        <label className="block text-[13px] font-medium text-slate-700">
          Company
          <input required value={f.company} onChange={set('company')} className={`${input} mt-1.5`} autoComplete="organization" />
        </label>
        <label className="block text-[13px] font-medium text-slate-700">
          Work email
          <input required type="email" value={f.email} onChange={set('email')} className={`${input} mt-1.5`} autoComplete="email" />
        </label>
        <label className="block text-[13px] font-medium text-slate-700">
          Main market
          <select value={f.country} onChange={set('country')} className={`${input} mt-1.5 bg-white`}>
            {['Uganda', 'Kenya', 'Rwanda', 'Tanzania', 'Several'].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="block text-[13px] font-medium text-slate-700">
        What kind of tenders do you bid for?
        <textarea value={f.message} onChange={set('message')} rows={4} className={`${input} mt-1.5`} />
      </label>
      <button type="submit" className="bg-[#111] text-white text-[14px] px-6 py-3 rounded-[10px] hover:bg-black">
        {button}
      </button>
      <p className="text-[13px] text-slate-500">
        This opens your email app with the details filled in. You can also write to{' '}
        <a href={`mailto:${SITE.email}`} className="underline">{SITE.email}</a> directly.
      </p>
    </form>
  )
}
