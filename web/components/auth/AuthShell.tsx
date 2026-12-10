import Image from "next/image";
import Link from "next/link";
import { Bell, FileSearch, Globe2 } from "lucide-react";

const POINTS = [
  { icon: Globe2, title: "Four markets, one feed", text: "Uganda, Kenya, Rwanda and Tanzania ICT tenders from government portals and development banks." },
  { icon: Bell, title: "Alerts that match your firm", text: "Get notified when a tender fits your categories, budget range and tech stack." },
  { icon: FileSearch, title: "See who wins", text: "Browse awarded contracts to price your next bid with real numbers." },
];

function Aside() {
  return (
    <aside className="relative hidden overflow-hidden bg-[#0d1712] text-white lg:flex lg:w-[44%] lg:max-w-[640px] lg:flex-col lg:justify-between lg:p-14 xl:p-16">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse at 30% 20%, #000 0%, transparent 70%)",
          WebkitMaskImage: "radial-gradient(ellipse at 30% 20%, #000 0%, transparent 70%)",
        }}
      />
      <div className="pointer-events-none absolute -bottom-40 -right-40 h-[480px] w-[480px] rounded-full bg-[#477a56] opacity-25 blur-[120px]" />

      <Link href="/" className="relative inline-flex w-fit" aria-label="Cogpite home">
        <Image src="/logo-horizontal-white.svg" alt="Cogpite" width={140} height={40} priority className="h-9 w-auto" />
      </Link>

      <div className="relative max-w-md">
        <p className="text-[13px] font-medium uppercase tracking-[0.14em] text-[#9bc4a8]">Tender intelligence</p>
        <h2 className="mt-4 text-[34px] font-light leading-[1.15] tracking-tight xl:text-[40px]">
          Find the tenders worth bidding on, before everyone else does.
        </h2>
        <ul className="mt-12 space-y-7">
          {POINTS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5">
                <Icon size={18} strokeWidth={1.75} className="text-[#9bc4a8]" />
              </span>
              <div>
                <p className="text-[15px] font-medium text-white">{title}</p>
                <p className="mt-1 text-sm leading-relaxed text-white/60">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <p className="relative text-xs text-white/40">Built in Kampala for East African ICT firms.</p>
    </aside>
  );
}

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  banner,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  banner?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-white text-slate-900 dark:bg-[#0b0f0d] dark:text-slate-100">
      <main className="flex min-h-screen flex-1 flex-col px-6 py-8 sm:px-10">
        <header className="lg:hidden">
          <Link href="/" className="inline-flex" aria-label="Cogpite home">
            <Image src="/logo-horizontal.svg" alt="Cogpite" width={120} height={34} priority className="h-8 w-auto dark:hidden" />
            <Image src="/logo-horizontal-white.svg" alt="" width={120} height={34} priority className="hidden h-8 w-auto dark:block" />
          </Link>
        </header>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[400px]">
            <h1 className="text-[28px] font-semibold leading-tight tracking-tight sm:text-[30px]">{title}</h1>
            {subtitle && <p className="mt-2 text-[15px] leading-relaxed text-slate-500 dark:text-slate-400">{subtitle}</p>}
            {banner && <div className="mt-6">{banner}</div>}
            <div className="mt-8">{children}</div>
            {footer && <div className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400">{footer}</div>}
          </div>
        </div>

        <nav aria-label="Legal" className="flex items-center justify-center gap-5 text-xs text-slate-400">
          <Link href="/terms" className="hover:text-slate-600 dark:hover:text-slate-300">Terms</Link>
          <Link href="/privacy" className="hover:text-slate-600 dark:hover:text-slate-300">Privacy</Link>
          <Link href="/contact" className="hover:text-slate-600 dark:hover:text-slate-300">Help</Link>
        </nav>
      </main>
      <Aside />
    </div>
  );
}
