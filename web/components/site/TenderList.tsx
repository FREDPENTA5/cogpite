import { SOURCE_LABELS, type Tender } from '@/lib/uganda'

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Kampala' })

const fmtValue = (v?: number, c?: string) =>
  v ? `${c ?? 'UGX'} ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(v)}` : null

export default function TenderList({ tenders, emptyText }: { tenders: Tender[]; emptyText: string }) {
  if (tenders.length === 0) {
    return <p className="rounded-xl bg-[#f6f6f6] p-6 text-[15px] text-slate-600 leading-relaxed">{emptyText}</p>
  }
  return (
    <ol className="divide-y divide-slate-100 rounded-2xl ring-1 ring-slate-200">
      {tenders.map((t) => (
        <li key={t.id} className="p-5 md:p-6">
          <h3 className="text-[16px] font-semibold text-slate-900 leading-snug mb-1.5">
            <a href={t.url} target="_blank" rel="noopener nofollow" className="hover:underline">{t.title}</a>
          </h3>
          <p className="text-[14px] text-slate-600 mb-2">{t.buyer}</p>
          <dl className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-slate-500">
            <div>
              <dt className="inline">Closes </dt>
              <dd className="inline font-medium text-slate-800"><time dateTime={t.deadline}>{fmtDate(t.deadline)}</time></dd>
            </div>
            {t.source && (
              <div>
                <dt className="inline">Source </dt>
                <dd className="inline">{SOURCE_LABELS[t.source]}</dd>
              </div>
            )}
            {t.method && (
              <div>
                <dt className="inline">Method </dt>
                <dd className="inline">{t.method}</dd>
              </div>
            )}
            {fmtValue(t.value, t.currency) && (
              <div>
                <dt className="inline">Estimate </dt>
                <dd className="inline">{fmtValue(t.value, t.currency)}</dd>
              </div>
            )}
          </dl>
        </li>
      ))}
    </ol>
  )
}
