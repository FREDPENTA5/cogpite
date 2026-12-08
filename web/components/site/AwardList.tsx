import { formatMoney, type Award } from '@/lib/awards-shared'

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Kampala' })

export default function AwardList({ awards, emptyText }: { awards: Award[]; emptyText: string }) {
  if (awards.length === 0) {
    return <p className="rounded-xl bg-[#f6f6f6] p-6 text-[15px] text-slate-600 leading-relaxed">{emptyText}</p>
  }
  return (
    <ol className="divide-y divide-slate-100 rounded-2xl ring-1 ring-slate-200">
      {awards.map((a) => (
        <li key={a.id} className="p-5 md:p-6">
          <h3 className="text-[16px] font-semibold text-slate-900 leading-snug mb-1.5">{a.title}</h3>
          <p className="text-[14px] text-slate-700 mb-1">
            Awarded to <span className="font-medium">{a.suppliers.join(', ')}</span>
          </p>
          <p className="text-[14px] text-slate-600 mb-2">{a.buyer}</p>
          <dl className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-slate-500">
            <div>
              <dt className="inline">Value </dt>
              <dd className="inline font-medium text-slate-800">{formatMoney(a.amount, a.currency)}</dd>
            </div>
            <div>
              <dt className="inline">Awarded </dt>
              <dd className="inline"><time dateTime={a.date}>{fmtDate(a.date)}</time></dd>
            </div>
            {a.method && (
              <div>
                <dt className="inline">Method </dt>
                <dd className="inline capitalize">{a.method}</dd>
              </div>
            )}
          </dl>
        </li>
      ))}
    </ol>
  )
}
