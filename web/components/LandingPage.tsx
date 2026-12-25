"use client";

import React from "react";
import Link from "next/link";
import {
  Search, 
  Bell, 
  CheckCircle2, 
  ShieldCheck, 
  Globe, 
  Building2, 
  Zap,
  Briefcase,
  ChevronRight,
  BarChart3,
  ArrowRight
} from "lucide-react";
import "@/app/landing.css";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import PricingSection from "@/components/pricing/PricingSection";
import PhoneHero from "@/components/landing/PhoneHero";
import Reveal from "@/components/landing/Reveal";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#fafafa] text-slate-900 font-sans selection:bg-slate-200 selection:text-slate-900">
      {/* FAQ Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": [
              {
                "@type": "Question",
                "name": "What is Cogpite?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Cogpite is an AI-powered procurement intelligence platform that helps East African ICT companies discover, track, and win government tenders. It automatically scrapes official procurement portals like PPDA (Uganda), PPRA (Kenya), and RPPA (Rwanda) and delivers relevant RFPs directly to your dashboard."
                }
              },
              {
                "@type": "Question",
                "name": "Which countries does Cogpite cover?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Cogpite currently covers government procurement portals in Uganda (PPDA), Kenya (PPRA), Rwanda (RPPA), and Tanzania (PPRA), with plans to expand to more East African countries."
                }
              },
              {
                "@type": "Question",
                "name": "How does Cogpite's AI matching work?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Cogpite's AI engine reads every published tender, extracts key details including scope, budget, deadline, and requirements, categorizes it by sector, and scores it against your company profile. You only see tenders relevant to your capabilities with a match confidence score."
                }
              },
              {
                "@type": "Question",
                "name": "How much does Cogpite cost?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Cogpite has two plans. Local Scout costs $99 a month and covers one country with 3 alert rules, 2 team seats and up to 50 saved tenders. Enterprise Hunter costs $499 a month and covers Uganda, Kenya, Rwanda and Tanzania with AI tech-stack extraction, real-time alerts, unlimited seats and API access."
                }
              },
              {
                "@type": "Question",
                "name": "How often are tenders updated on Cogpite?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Cogpite scrapes procurement portals multiple times daily, ensuring you see new tenders within hours of publication. Enterprise Hunter users get real-time email and webhook notifications for high-confidence matches."
                }
              },
              {
                "@type": "Question",
                "name": "What types of tenders does Cogpite track?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Cogpite tracks all categories of government procurement including ICT services, software development, hardware supply, consulting, infrastructure, cybersecurity, and more. You can filter by sector, budget range, tech stack requirements, and location."
                }
              }
            ]
          })
        }}
      />
      
      <SiteHeader />

      <main>

      {/* ═══════════════════════════════════════════════════════════
          HERO — Clean original editorial hero (no eyebrow pills)
      ═══════════════════════════════════════════════════════════ */}
      <section className="relative pt-[112px] sm:pt-[132px] md:pt-[156px] pb-0 overflow-hidden bg-[#f7f8fb]">
        <div className="relative hero-in max-w-3xl mx-auto px-5 sm:px-6 text-center z-20">
          <h1 className="text-[32px] sm:text-[46px] md:text-[58px] lg:text-[66px] font-light text-[#0b0c10] leading-[1.08] tracking-[-0.03em] mb-5">
            Know exactly which{'\u00A0'}
            <br className="hidden md:block" />
            tenders match you.
          </h1>
          
          <p className="text-[15px] sm:text-[16.5px] md:text-[17px] font-normal text-[#5d606e] max-w-[490px] mx-auto mb-8 leading-[1.65]">
            Know exactly where your next bid is. Get a clearer pipeline
            and spend less time chasing what still needs your attention.
          </p>
          
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 max-w-[320px] sm:max-w-none mx-auto">
            <Link href="/signup" className="bg-[#0b0c10] text-white font-medium text-[14px] px-6 py-[11px] rounded-[6px] hover:bg-black transition-colors text-center">
              Get Started
            </Link>
            <Link href="/demo" className="bg-white text-[#0b0c10] font-medium text-[14px] px-6 py-[11px] rounded-[6px] border border-[#d5d9e2] hover:border-[#0b0c10] transition-colors text-center">
              Request Access
            </Link>
          </div>
        </div>

        <PhoneHero />
      </section>

      {/* Social Proof / Trusted By */}
      <section className="py-12 bg-[#f7f7f7]">
        <Reveal>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-center text-[11px] font-medium text-[#4d6b53] uppercase tracking-[0.2em] mb-8">
            Aggregating RFPs from East Africa's top procurement portals
          </p>
          <div className="flex flex-wrap justify-center items-center gap-10 lg:gap-20 text-[#666]">
            <div className="flex items-center gap-2.5 hover:text-[#555] transition-colors">
              <img width={20} height={20} src="https://www.google.com/s2/favicons?domain=ppda.go.ug&sz=32" alt="" className="w-5 h-5 grayscale" />
              <span className="font-medium text-[15px] tracking-tight">PPDA Uganda</span>
            </div>
            <div className="flex items-center gap-2.5 hover:text-[#555] transition-colors">
              <img width={20} height={20} src="https://www.google.com/s2/favicons?domain=ppra.go.ke&sz=32" alt="" className="w-5 h-5 grayscale" />
              <span className="font-medium text-[15px] tracking-tight">PPRA Kenya</span>
            </div>
            <div className="flex items-center gap-2.5 hover:text-[#555] transition-colors">
              <img width={20} height={20} src="https://www.google.com/s2/favicons?domain=rppa.gov.rw&sz=32" alt="" className="w-5 h-5 grayscale" />
              <span className="font-medium text-[15px] tracking-tight">RPPA Rwanda</span>
            </div>
            <div className="flex items-center gap-2.5 hover:text-[#555] transition-colors">
              <img width={20} height={20} src="https://www.google.com/s2/favicons?domain=devex.com&sz=32" alt="" className="w-5 h-5 grayscale" />
              <span className="font-medium text-[15px] tracking-tight">DevEx</span>
            </div>
          </div>
        </div>
        </Reveal>
      </section>

      {/* Feature Showcase — Bachs Architectural Hairline Grid */}
      <section id="features" className="py-16 md:py-24 bg-white border-t border-[#e7e9f0]">
        <Reveal>
        <div className="max-w-[1100px] mx-auto px-5 sm:px-6 lg:px-10">
          <div className="max-w-2xl mb-12 md:mb-16">
            <h2 className="text-[28px] sm:text-[38px] md:text-[44px] font-normal text-[#0b0c10] mb-4 leading-[1.1] tracking-[-0.03em]">
              Everything you need to win government contracts.
            </h2>
            <p className="text-[15.5px] sm:text-[16.5px] text-[#5d606e] leading-[1.65]">
              Discover opportunities, extract tender requirements with AI, and manage your bid pipeline across East Africa in one clean workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 border border-[#e7e9f0] rounded-[8px] overflow-hidden divide-y md:divide-y-0 md:divide-x divide-[#e7e9f0] bg-white">
            {/* 01 — Discover */}
            <div className="p-7 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="text-[12px] font-medium text-[#5d606e] tracking-[0.06em] mb-6">01 · DISCOVERY</div>
                <div className="text-[32px] font-normal text-[#0b0c10] tracking-[-0.03em] mb-2 tabular-nums">15+ portals</div>
                <h3 className="text-[15.5px] font-medium text-[#0b0c10] mb-2">Continuous portal scraping</h3>
                <p className="text-[14px] text-[#5d606e] leading-[1.65]">
                  e-GP Uganda, Kenya PPIP, RPPA Rwanda, World Bank, and PPDA open data—monitored automatically every day.
                </p>
              </div>
            </div>
            
            {/* 02 — Extract */}
            <div className="p-7 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="text-[12px] font-medium text-[#5d606e] tracking-[0.06em] mb-6">02 · AI EXTRACTION</div>
                <div className="text-[32px] font-normal text-[#0b0c10] tracking-[-0.03em] mb-2 tabular-nums">Seconds</div>
                <h3 className="text-[15.5px] font-medium text-[#0b0c10] mb-2">Structured bid qualification</h3>
                <p className="text-[14px] text-[#5d606e] leading-[1.65]">
                  Our AI reads tender notices to surface required tech stack, budget tier, complexity, and executive summaries instantly.
                </p>
              </div>
            </div>
            
            {/* 03 — Alerts */}
            <div className="p-7 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="text-[12px] font-medium text-[#5d606e] tracking-[0.06em] mb-6">03 · ALERTS &amp; PIPELINE</div>
                <div className="text-[32px] font-normal text-[#0b0c10] tracking-[-0.03em] mb-2">Real-time</div>
                <h3 className="text-[15.5px] font-medium text-[#0b0c10] mb-2">Instant team alerts</h3>
                <p className="text-[14px] text-[#5d606e] leading-[1.65]">
                  Set custom country, category, and stack rules. Save tenders, add team notes, and never miss a submission deadline.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-10">
            <Link href="/signup" className="inline-flex items-center gap-2 bg-[#0b0c10] text-white font-medium text-[14px] px-6 py-2.5 rounded-[6px] hover:bg-black transition-colors">
              Start finding contracts
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
        </Reveal>
      </section>

      {/* Problem / Solution Image-text block — Bachs Hairline Canvas */}
      <section className="py-16 md:py-24 bg-[#f7f8fb] border-t border-[#e7e9f0]">
        <Reveal>
        <div className="max-w-[1100px] mx-auto px-5 sm:px-6 lg:px-10">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5">
              <div className="text-[12px] font-medium text-[#5d606e] tracking-[0.06em] uppercase mb-4">
                Built for capture teams
              </div>
              <h2 className="text-[28px] sm:text-[36px] font-normal text-[#0b0c10] mb-4 tracking-[-0.03em] leading-[1.12]">
                The operating system for East African GovCon.
              </h2>
              <p className="text-[15px] text-[#5d606e] mb-8 leading-[1.65]">
                Stop managing your pipeline in fragmented spreadsheets and disconnected folders. Cogpite brings your entire capture process into one clean, structured workspace.
              </p>
              <ul className="divide-y divide-[#e7e9f0] border-t border-b border-[#e7e9f0]">
                <li className="py-4 flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-[#4b55f6] flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="text-[14.5px] font-medium text-[#0b0c10]">Single source of truth</h3>
                    <p className="text-[13.5px] text-[#5d606e] mt-0.5 leading-[1.55]">All East African tenders in one unified, searchable dashboard.</p>
                  </div>
                </li>
                <li className="py-4 flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-[#4b55f6] flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="text-[14.5px] font-medium text-[#0b0c10]">AI extraction</h3>
                    <p className="text-[13.5px] text-[#5d606e] mt-0.5 leading-[1.55]">We parse notices instantly and surface budget tier, tech stack, and complexity.</p>
                  </div>
                </li>
                <li className="py-4 flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-[#4b55f6] flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="text-[14.5px] font-medium text-[#0b0c10]">Real-time alerts</h3>
                    <p className="text-[13.5px] text-[#5d606e] mt-0.5 leading-[1.55]">Get notified the moment a contract matching your criteria is published.</p>
                  </div>
                </li>
              </ul>
            </div>
            
            <div className="lg:col-span-7">
              <div className="rounded-[8px] bg-white p-1.5 border border-[#e7e9f0] shadow-[0_12px_36px_rgba(11,12,16,0.06)]">
                <div className="rounded-[6px] overflow-hidden bg-[#f7f8fb] border border-[#f0f1f5]">
                  <img width={1440} height={900} src="/screenshots/dashboard-detail.png" alt="Cogpite AI tender dashboard showing extracted budget, tech stack, and match score" className="w-full h-auto block" loading="lazy" />
                </div>
              </div>
            </div>
          </div>
        </div>
        </Reveal>
      </section>

      {/* Testimonials — Bachs Hairline 2-Column Split */}
      <section className="py-16 md:py-24 bg-white border-t border-[#e7e9f0]">
        <Reveal>
        <div className="max-w-[1100px] mx-auto px-5 sm:px-6 lg:px-10">
          <div className="max-w-2xl mb-12">
            <h2 className="text-[28px] sm:text-[36px] md:text-[40px] font-normal text-[#0b0c10] mb-3 tracking-[-0.03em] leading-[1.12]">
              Built for East African ICT bid teams.
            </h2>
            <p className="text-[15.5px] text-[#5d606e]">
              Less time checking portals, more time writing winning proposals.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 border border-[#e7e9f0] rounded-[8px] overflow-hidden divide-y md:divide-y-0 md:divide-x divide-[#e7e9f0]">
            <div className="p-7 sm:p-9 bg-white">
              <p className="text-[15px] text-[#0b0c10] mb-7 leading-[1.65]">
                &ldquo;Before Cogpite, we were missing about 60% of the relevant government IT tenders in Uganda because we couldn&apos;t check every district website. Now we get notified as soon as a web or infrastructure project is posted.&rdquo;
              </p>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-[#f7f8fb] rounded-full border border-[#e7e9f0] flex items-center justify-center text-[#0b0c10] font-medium text-xs">DM</div>
                <div>
                  <p className="text-[#0b0c10] font-medium text-[13.5px]">David M.</p>
                  <p className="text-[12.5px] text-[#5d606e]">CTO, Kampala Solutions</p>
                </div>
              </div>
            </div>
            
            <div className="p-7 sm:p-9 bg-white">
              <p className="text-[15px] text-[#0b0c10] mb-7 leading-[1.65]">
                &ldquo;Instead of downloading a 100-page PPRA tender document just to find out the scope doesn&apos;t fit, Cogpite surfaces the budget tier, tech requirements, and deadline immediately. Huge time saver for our BD team.&rdquo;
              </p>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-[#f7f8fb] rounded-full border border-[#e7e9f0] flex items-center justify-center text-[#0b0c10] font-medium text-xs">SK</div>
                <div>
                  <p className="text-[#0b0c10] font-medium text-[13.5px]">Sarah K.</p>
                  <p className="text-[12.5px] text-[#5d606e]">BD Manager, Nairobi Tech</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        </Reveal>
      </section>

      {/* Pricing — Unified Bachs Split Architectural PricingSection */}
      <section id="pricing" className="py-16 md:py-24 bg-[#f7f8fb] border-t border-[#e7e9f0]">
        <Reveal>
        <div className="max-w-[1100px] mx-auto px-5 sm:px-6 lg:px-10">
          <div className="max-w-2xl mb-10">
            <h2 className="text-[28px] sm:text-[38px] md:text-[44px] font-normal text-[#0b0c10] mb-3 tracking-[-0.03em] leading-[1.1]">
              Simple, transparent pricing.
            </h2>
            <p className="text-[15.5px] text-[#5d606e]">
              No setup fees. Pay with USD cards or Uganda Mobile Money.
            </p>
          </div>

          <PricingSection />
        </div>
        </Reveal>
      </section>

      {/* FAQ Section — Critical for AI Overview & Featured Snippets */}
      <section id="faq" className="py-16 md:py-24 bg-white border-t border-[#e7e9f0]">
        <Reveal>
        <div className="max-w-3xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="mb-10">
            <h2 className="text-[28px] sm:text-[34px] font-normal text-[#0b0c10] mb-2 tracking-[-0.03em]">
              Questions
            </h2>
            <p className="text-[15px] text-[#5d606e]">Everything you need to know about Cogpite.</p>
          </div>
          
          <div className="space-y-0 divide-y divide-[#e7e9f0] border-y border-[#e7e9f0]">
            <details className="group py-6" open>
              <summary className="flex items-center justify-between cursor-pointer list-none">
                <h3 className="text-[16px] font-semibold text-slate-900 pr-4">What is Cogpite?</h3>
                <ChevronRight className="w-5 h-5 text-slate-400 transition-transform group-open:rotate-90 flex-shrink-0" />
              </summary>
              <p className="mt-4 text-[15px] text-slate-600 leading-relaxed font-light">
                Cogpite is an AI-powered procurement intelligence platform built for East African ICT firms. It automatically scrapes official government procurement portals — including PPDA (Uganda), PPRA (Kenya), RPPA (Rwanda), and PPRA (Tanzania) — extracts key details from tender documents using AI, and delivers matching RFPs directly to your dashboard with a confidence score.
              </p>
            </details>

            <details className="group py-6">
              <summary className="flex items-center justify-between cursor-pointer list-none">
                <h3 className="text-[16px] font-semibold text-slate-900 pr-4">Which countries and procurement portals does Cogpite cover?</h3>
                <ChevronRight className="w-5 h-5 text-slate-400 transition-transform group-open:rotate-90 flex-shrink-0" />
              </summary>
              <p className="mt-4 text-[15px] text-slate-600 leading-relaxed font-light">
                Cogpite currently scrapes 15+ procurement portals across four East African countries: Uganda (PPDA, district local governments), Kenya (PPRA, county governments), Rwanda (RPPA), and Tanzania (PPRA). We also monitor international development portals like DevEx and ReliefWeb for donor-funded ICT opportunities in the region.
              </p>
            </details>

            <details className="group py-6">
              <summary className="flex items-center justify-between cursor-pointer list-none">
                <h3 className="text-[16px] font-semibold text-slate-900 pr-4">How does the AI matching and extraction work?</h3>
                <ChevronRight className="w-5 h-5 text-slate-400 transition-transform group-open:rotate-90 flex-shrink-0" />
              </summary>
              <p className="mt-4 text-[15px] text-slate-600 leading-relaxed font-light">
                When a new tender is published, Cogpite's AI engine downloads and parses the full document (PDF, DOC, or web page). It extracts the scope of work, required tech stack, budget tier, submission deadline, and evaluation criteria. It then scores the tender against your company's profile — your tech capabilities, preferred budget range, and sector focus — generating a match confidence percentage. This means you only spend time on tenders you're genuinely positioned to win.
              </p>
            </details>

            <details className="group py-6">
              <summary className="flex items-center justify-between cursor-pointer list-none">
                <h3 className="text-[16px] font-semibold text-slate-900 pr-4">How much does Cogpite cost?</h3>
                <ChevronRight className="w-5 h-5 text-slate-400 transition-transform group-open:rotate-90 flex-shrink-0" />
              </summary>
              <p className="mt-4 text-[15px] text-slate-600 leading-relaxed font-light">
                Cogpite has two plans. Local Scout costs $99 a month and covers one country (for example Uganda) with 3 alert rules, 2 team seats and up to 50 saved tenders. Enterprise Hunter costs $499 a month and adds every East African market, AI tech stack extraction, real-time email and webhook alerts, unlimited seats and API access. <Link href="/pricing" className="underline">Compare the plans</Link>.
              </p>
            </details>

            <details className="group py-6">
              <summary className="flex items-center justify-between cursor-pointer list-none">
                <h3 className="text-[16px] font-semibold text-slate-900 pr-4">How is Cogpite different from manually checking PPDA or PPRA?</h3>
                <ChevronRight className="w-5 h-5 text-slate-400 transition-transform group-open:rotate-90 flex-shrink-0" />
              </summary>
              <p className="mt-4 text-[15px] text-slate-600 leading-relaxed font-light">
                Manual checking means visiting multiple procurement websites daily, downloading PDFs, reading through hundreds of pages, and hoping you didn't miss anything. Cogpite automates this entire process — we scrape 15+ portals multiple times per day, instantly parse documents with AI, and alert you only when a tender matches your specific capabilities. Our users report discovering 60% more relevant opportunities and saving 10+ hours per week on procurement research.
              </p>
            </details>

            <details className="group py-6">
              <summary className="flex items-center justify-between cursor-pointer list-none">
                <h3 className="text-[16px] font-semibold text-slate-900 pr-4">What types of tenders does Cogpite track?</h3>
                <ChevronRight className="w-5 h-5 text-slate-400 transition-transform group-open:rotate-90 flex-shrink-0" />
              </summary>
              <p className="mt-4 text-[15px] text-slate-600 leading-relaxed font-light">
                Cogpite focuses on ICT and technology procurement but tracks all categories of government tenders including software development, systems integration, hardware supply, network infrastructure, cybersecurity, cloud migration, consulting, training, and managed services. You can set filters to focus only on the categories and budget tiers relevant to your firm.
              </p>
            </details>
          </div>
        </div>
        </Reveal>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-[#f7f8fb] border-t border-[#e7e9f0]">
        <Reveal>
        <div className="max-w-[1100px] mx-auto px-5 sm:px-6 lg:px-10">
          <h2 className="text-[28px] sm:text-[40px] md:text-[46px] font-normal text-[#0b0c10] mb-3 tracking-[-0.03em] leading-[1.1]">
            Start winning more contracts.
          </h2>
          <p className="text-[15.5px] sm:text-[16.5px] text-[#5d606e] mb-8 max-w-xl">
            Open an account, set your market and stack alerts, or book a walkthrough with our team.
          </p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 max-w-[320px] sm:max-w-none">
            <Link href="/signup" className="px-6 py-2.5 bg-[#0b0c10] hover:bg-black text-white text-[14px] font-medium rounded-[6px] transition-colors text-center">
              Get started
            </Link>
            <Link href="/demo" className="px-6 py-2.5 bg-white hover:bg-[#f7f8fb] text-[#0b0c10] text-[14px] font-medium rounded-[6px] border border-[#d5d9e2] transition-colors text-center">
              Talk to sales
            </Link>
          </div>
        </div>
        </Reveal>
      </section>

      </main>

      <SiteFooter />
    </div>
  );
}
