import Image from "next/image";
import Link from "next/link";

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
    <main className="flex min-h-screen flex-1 flex-col px-6 py-8 sm:px-10 lg:px-14">
        <header>
          <Link href="/" className="inline-flex" aria-label="Cogpite home">
            <Image src="/logo-horizontal.svg" alt="Cogpite" width={120} height={34} priority className="h-8 w-auto dark:hidden" />
            <Image src="/logo-horizontal-white.svg" alt="" width={120} height={34} priority className="hidden h-8 w-auto dark:block" />
          </Link>
        </header>

        <div className="flex flex-1 items-start justify-center py-10 sm:items-center sm:py-12">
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
  );
}
