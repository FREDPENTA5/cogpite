"use client";

import { useId, useState } from "react";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Info } from "lucide-react";

const inputBase =
  "h-11 w-full rounded-lg border bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 outline-none transition-[border-color,box-shadow] sm:text-[15px] " +
  "dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 disabled:cursor-not-allowed disabled:opacity-60";
const inputOk =
  "border-slate-300 hover:border-slate-400 focus:border-[#477a56] focus:ring-4 focus:ring-[#477a56]/15 dark:border-slate-700 dark:hover:border-slate-600";
const inputBad = "border-red-500 focus:border-red-500 focus:ring-4 focus:ring-red-500/15";

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent ${className}`}
    />
  );
}

type FieldProps = {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: React.ReactNode;
  labelAside?: React.ReactNode;
  type?: string;
  autoComplete?: string;
  autoFocus?: boolean;
  required?: boolean;
  optional?: boolean;
  disabled?: boolean;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  placeholder?: string;
  maxLength?: number;
  trailing?: React.ReactNode;
};

export function TextField({
  label, name, value, onChange, error, hint, labelAside, type = "text", autoComplete, autoFocus,
  required, optional, disabled, inputMode, placeholder, maxLength, trailing,
}: FieldProps) {
  const id = useId();
  const describedBy = [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-slate-800 dark:text-slate-200">
          {label}
          {optional && <span className="ml-1.5 font-normal text-slate-400">Optional</span>}
        </label>
        {labelAside}
      </div>
      <div className="relative">
      <input
        id={id}
        name={name}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        required={required}
        disabled={disabled}
        inputMode={inputMode}
        placeholder={placeholder}
        maxLength={maxLength}
        autoCapitalize={type === "email" ? "none" : undefined}
        autoCorrect={type === "email" ? "off" : undefined}
        spellCheck={type === "email" ? false : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`${inputBase} ${error ? inputBad : inputOk} ${trailing ? "pr-12" : ""}`}
      />
      {trailing && <div className="absolute right-1 top-1/2 -translate-y-1/2">{trailing}</div>}
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 flex items-start gap-1.5 text-[13px] leading-snug text-red-600 dark:text-red-400">
          <AlertCircle size={14} className="mt-[1px] shrink-0" aria-hidden />
          {error}
        </p>
      )}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-[13px] leading-snug text-slate-500 dark:text-slate-400">{hint}</p>
      )}
    </div>
  );
}

// Advisory only. The server enforces the real rules. Length counts most, as current guidance says.
function strength(pw: string): { score: number; label: string } {
  if (!pw) return { score: 0, label: "" };
  if (pw.length < 8) return { score: 1, label: "Too short" };
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(pw)).length;
  const score = 1 + (pw.length >= 12 ? 1 : 0) + (classes >= 2 ? 1 : 0) + (pw.length >= 16 || classes >= 3 ? 1 : 0);
  return { score, label: ["", "Weak", "Fair", "Good", "Strong"][score] };
}

export function PasswordField({
  showStrength, hint, ...props
}: Omit<FieldProps, "type"> & { showStrength?: boolean }) {
  const [visible, setVisible] = useState(false);
  const id = useId();
  const s = showStrength ? strength(props.value) : null;
  const bar = !s ? "" : s.score <= 1 ? "bg-red-500" : s.score === 2 ? "bg-amber-500" : "bg-[#477a56]";
  const tooShort = !!s && !!props.value && props.value.length < 8;
  return (
    <div>
      <TextField
        {...props}
        type={visible ? "text" : "password"}
        hint={s && props.value ? undefined : hint}
        trailing={
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            className="flex h-9 w-9 items-center justify-center rounded-md text-slate-400 transition hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#477a56]/40 dark:hover:text-slate-200"
          >
            {visible ? <EyeOff size={18} strokeWidth={1.75} /> : <Eye size={18} strokeWidth={1.75} />}
          </button>
        }
      />
      {s && props.value && !props.error && (
        <div className="mt-2" id={`${id}-strength`}>
          <div className="flex gap-1.5" aria-hidden>
            {[1, 2, 3, 4].map((i) => (
              <span key={i} className={`h-1 flex-1 rounded-full transition-colors ${i <= s.score && props.value ? bar : "bg-slate-200 dark:bg-slate-800"}`} />
            ))}
          </div>
          <p className="mt-1.5 text-[13px] text-slate-500 dark:text-slate-400" aria-live="polite">
            {props.value ? s.label : null}
            {props.value && (tooShort || !props.value) && hint ? ". " : ""}
            {tooShort || !props.value ? hint : null}
          </p>
        </div>
      )}
    </div>
  );
}

export function SubmitButton({
  loading,
  children,
  loadingText,
  badge,
}: {
  loading: boolean;
  children: React.ReactNode;
  loadingText?: string;
  badge?: string;
}) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="relative flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#111] text-[15px] font-medium text-white transition hover:bg-[#2b2b2b] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#477a56]/30 disabled:cursor-not-allowed disabled:opacity-80 dark:bg-white dark:text-[#111] dark:hover:bg-slate-200"
    >
      {loading && <Spinner />}
      <span>{loading ? loadingText ?? children : children}</span>
      {badge && !loading && (
        <span className="absolute right-3 rounded bg-white/15 px-1.5 py-0.5 text-[11px] font-medium text-white/90 dark:bg-black/10 dark:text-[#111]">
          {badge}
        </span>
      )}
    </button>
  );
}

export function GoogleButton({
  href,
  children = "Continue with Google",
  badge,
}: {
  href: string;
  children?: React.ReactNode;
  badge?: string;
}) {
  return (
    <a
      href={href}
      className="relative flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white text-[15px] font-medium text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#477a56]/25 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
    >
      <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" aria-hidden>
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
      </svg>
      <span>{children}</span>
      {badge && (
        <span className="absolute right-3 rounded bg-[#eef0ff] px-1.5 py-0.5 text-[11px] font-medium text-[#4b55f6]">
          {badge}
        </span>
      )}
    </a>
  );
}

export function OrDivider() {
  return (
    <div className="my-6 flex items-center gap-4" role="separator">
      <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
      <span className="text-xs text-slate-400">or</span>
      <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
    </div>
  );
}

export function Notice({ tone = "error", children }: { tone?: "error" | "info" | "success"; children: React.ReactNode }) {
  const styles = {
    error: "border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200",
    info: "border-[#477a56]/25 bg-[#477a56]/[0.07] text-[#2f5b3d] dark:border-[#477a56]/40 dark:bg-[#477a56]/10 dark:text-[#b6d6c0]",
    success: "border-[#477a56]/25 bg-[#477a56]/[0.07] text-[#2f5b3d] dark:border-[#477a56]/40 dark:bg-[#477a56]/10 dark:text-[#b6d6c0]",
  }[tone];
  const Icon = tone === "error" ? AlertCircle : tone === "success" ? CheckCircle2 : Info;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm leading-snug ${styles}`}>
      <Icon size={16} className="mt-[1px] shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  );
}

export const linkClass =
  "font-medium text-slate-900 underline decoration-slate-300 underline-offset-4 transition hover:decoration-slate-900 dark:text-slate-100 dark:decoration-slate-600 dark:hover:decoration-slate-200";
