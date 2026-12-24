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
        <div className="relative max-w-3xl mx-auto px-5 sm:px-6 text-center z-20">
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

        {/* ─── Hero Illustration ─── */}
        <div className="relative mt-6 sm:mt-8 max-w-[1100px] mx-auto h-[350px] sm:h-[420px] md:h-[620px] z-10 pointer-events-none select-none overflow-hidden">
          
          {/* Background Glow (The Ring) */}
          <div className="absolute top-[45%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-[#dcf2e1] opacity-75 blur-[70px] rounded-[100%] z-0"></div>
          <div className="absolute top-[45%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-[550px] h-[300px] bg-[#c5e6ce] opacity-70 blur-[50px] rounded-[100%] z-0"></div>
          <div className="absolute top-[45%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-[240px] h-[340px] bg-[#f7f7f7] opacity-90 blur-[30px] rounded-[100%] z-0"></div>

          {/* Sweeping Circular Arc */}
          <svg className="hidden md:block absolute top-0 left-0 w-full h-[600px] z-10" viewBox="0 0 1100 600" fill="none">
            <path id="arcPath" d="M 100,500 A 450 350 0 0 1 1000,500" fill="none" stroke="#e2e8f0" strokeWidth="1.2" />
            {/* Arc top → Phone top (center dashed) */}
            <path d="M 550,150 L 550,230" fill="none" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 4" />
            {/* Arc → PPRA Kenya pill (upper-left on arc) */}
            <path d="M 350,195 L 352,145" fill="none" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="3 4" />
            {/* Arc → RPPA Rwanda pill (upper-right on arc) */}
            <path d="M 700,195 L 693,145" fill="none" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="3 4" />
            {/* Arc → Min. of Health card (left side) */}
            <path d="M 170,385 L 100,195" fill="none" stroke="#e2e8f0" strokeWidth="1" />
            {/* Arc → Nairobi City card (right side) */}
            <path d="M 880,340 L 830,300" fill="none" stroke="#e2e8f0" strokeWidth="1" />
          </svg>

          {/* ─── Floating Pills (Scrape Sources) — sit ON the arc ─── */}
          <div className="hidden md:flex absolute top-[50%] left-[5%] z-20 px-4 py-1.5 bg-white/90 backdrop-blur rounded-[10px] shadow-[0_2px_15px_rgb(0,0,0,0.06)] border border-[#f1f1f1] text-[13px] font-normal text-[#555] items-center gap-2">
            <img width={16} height={16} src="https://www.google.com/s2/favicons?domain=ppda.go.ug&sz=32" alt="" className="w-4 h-4 rounded-sm" />
            PPDA Uganda
          </div>
          <div className="hidden md:flex absolute top-[22%] left-[32%] z-20 px-4 py-1.5 bg-white/90 backdrop-blur rounded-[10px] shadow-[0_2px_15px_rgb(0,0,0,0.06)] border border-[#f1f1f1] text-[13px] font-normal text-[#555] items-center gap-2">
            <img width={16} height={16} src="https://www.google.com/s2/favicons?domain=ppra.go.ke&sz=32" alt="" className="w-4 h-4 rounded-sm" />
            PPRA Kenya
          </div>
          <div className="hidden md:flex absolute top-[22%] left-[63%] z-20 px-4 py-1.5 bg-white/90 backdrop-blur rounded-[10px] shadow-[0_2px_15px_rgb(0,0,0,0.06)] border border-[#f1f1f1] text-[13px] font-normal text-[#555] items-center gap-2">
            <img width={16} height={16} src="https://www.google.com/s2/favicons?domain=rppa.gov.rw&sz=32" alt="" className="w-4 h-4 rounded-sm" />
            RPPA Rwanda
          </div>
          <div className="hidden md:flex absolute top-[80%] left-[75%] z-20 px-4 py-1.5 bg-white/90 backdrop-blur rounded-[10px] shadow-[0_2px_15px_rgb(0,0,0,0.06)] border border-[#f1f1f1] text-[13px] font-normal text-[#555] items-center gap-2">
            <img width={16} height={16} src="https://www.google.com/s2/favicons?domain=devex.com&sz=32" alt="" className="w-4 h-4 rounded-sm" />
            DevEx Tenders
          </div>

          {/* ─── Floating Card 1 (Upper-Left, outside phone) ─── */}
          <div className="hidden md:block absolute top-[30%] left-[3%] z-20 w-[220px] bg-white/90 backdrop-blur p-3 rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-[#f1f1f1]">
            <div className="flex justify-between items-center mb-1">
              <div className="flex items-center gap-2">
                <img width={20} height={20} src="https://www.google.com/s2/favicons?domain=health.go.ug&sz=32" alt="" className="w-5 h-5 rounded" />
                <span className="font-semibold text-[12px] text-[#222]">Min. of Health</span>
              </div>
              <span className="text-[9px] text-[#666]">now</span>
            </div>
            <p className="text-[10px] text-[#666] leading-[1.5]">
              Core Infrastructure Upgrade RFP published. Enterprise tier budget.
            </p>
          </div>

          {/* ─── Floating Card 2 (Lower-Left, below the arc) ─── */}
          <div className="hidden md:block absolute top-[62%] left-[2%] z-20 w-[220px] bg-white/90 backdrop-blur p-3 rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-[#f1f1f1]">
            <div className="flex justify-between items-center mb-1">
              <div className="flex items-center gap-2">
                <img width={20} height={20} src="https://www.google.com/s2/favicons?domain=gov.rw&sz=32" alt="" className="w-5 h-5 rounded" />
                <span className="font-semibold text-[12px] text-[#222]">Rwanda Gov</span>
              </div>
              <span className="text-[9px] text-[#666]">6m ago</span>
            </div>
            <p className="text-[10px] text-[#666] leading-[1.5]">
              Payment Portal Redesign matched your Next.js/Python tech stack.
            </p>
          </div>

          {/* ─── Floating Card 3 (Right, mid-height) ─── */}
          <div className="hidden md:block absolute top-[48%] left-[73%] z-20 w-[220px] bg-white/90 backdrop-blur p-3 rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-[#f1f1f1]">
            <div className="flex justify-between items-center mb-1">
              <div className="flex items-center gap-2">
                <img width={20} height={20} src="https://www.google.com/s2/favicons?domain=nairobi.go.ke&sz=32" alt="" className="w-5 h-5 rounded" />
                <span className="font-semibold text-[12px] text-[#222]">Nairobi City</span>
              </div>
              <span className="text-[9px] text-[#666]">10m ago</span>
            </div>
            <p className="text-[10px] text-[#666] leading-[1.5]">
              Municipal Parking AI RFP deadline extended by 14 days.
            </p>
          </div>

          {/* ─── Central Phone ─── */}
          <div className="absolute top-[15%] md:top-[32%] left-1/2 -translate-x-1/2 w-[240px] md:w-[280px] z-30">
            <div className="bg-[#0a0a0a] rounded-[42px] shadow-[0_30px_60px_rgb(0,0,0,0.2)] border-[6px] border-[#161616] ring-1 ring-black/5 overflow-hidden">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[100px] h-[22px] bg-[#161616] rounded-b-[16px] z-40"></div>

              <div className="flex items-center justify-between px-6 pt-3 pb-1">
                <span className="text-[10px] text-white/80 font-medium">9:41</span>
                <div className="flex items-center gap-1">
                  <span className="text-[8px] text-white/70">●●●</span>
                  <div className="w-1.5 h-1.5 bg-white/50 rounded-full"></div>
                  <div className="w-5 h-2.5 border border-white/50 rounded-[3px] relative">
                    <div className="absolute inset-[1px] right-[2px] bg-white/70 rounded-[2px]"></div>
                  </div>
                </div>
              </div>

              <div className="px-3 pb-3 pt-6 flex flex-col gap-2.5">
                
                {/* Primary notification */}
                <div className="bg-[#1c1c1e] rounded-2xl p-4 relative overflow-hidden">
                  <div className="absolute bottom-0 left-0 right-0 h-24 bg-[radial-gradient(ellipse_at_bottom_right,rgba(111,179,129,0.4)_0%,transparent_70%)]"></div>
                  <div className="absolute top-1/2 left-0 right-0 h-16 bg-[radial-gradient(ellipse_at_center,rgba(111,179,129,0.3)_0%,transparent_80%)] -skew-y-12 blur-md"></div>
                  
                  <div className="relative z-10">
                    <div className="flex items-center gap-1.5 mb-2.5">
                      <div className="w-4 h-4 bg-white/10 rounded"></div>
                      <span className="text-[10px] text-white/70 font-medium tracking-wide">COGPITE</span>
                      <span className="text-[9px] text-white/60 ml-auto">now</span>
                    </div>
                    <p className="text-white text-[14px] font-semibold mb-1 leading-tight">High Confidence Match!</p>
                    <p className="text-white/70 text-[12px] leading-tight mb-4">
                      Min. of Health Core Infrastructure<br/>94% match with your AWS/React stack.
                    </p>
                    <div className="flex gap-2.5">
                      <span className="flex-1 bg-[#477a56] hover:bg-[#528a62] transition-colors text-white text-[12px] font-medium py-2.5 rounded-[8px] text-center">Qualify Bid</span>
                      <span className="flex-1 bg-transparent text-white/70 text-[12px] font-medium py-2.5 rounded-[8px] border border-white/15 text-center hover:bg-white/5 transition-colors">Dismiss</span>
                    </div>
                  </div>
                </div>

                {/* Second notification */}
                <div className="bg-[#1c1c1e]/80 rounded-2xl p-4 border border-white/5">
                  <div className="flex items-center gap-1.5 mb-2">
                    <div className="w-4 h-4 bg-white/5 rounded"></div>
                    <span className="text-[10px] text-white/60 font-medium tracking-wide">COGPITE</span>
                    <span className="text-[9px] text-white/60 ml-auto">now</span>
                  </div>
                  <p className="text-white/80 text-[13px] font-semibold mb-0.5">2 RFPs closing this week</p>
                  <p className="text-white/70 text-[11px] leading-tight">Public Works Payment Portal (Rwanda)<br/>Tech Ministry Data Center (Kenya)</p>
                </div>

                {/* Third notification */}
                <div className="bg-[#1c1c1e]/60 rounded-2xl p-4 border border-white/5">
                  <div className="flex items-center gap-1.5 mb-2">
                    <div className="w-4 h-4 bg-white/5 rounded"></div>
                    <span className="text-[10px] text-white/60 font-medium tracking-wide">COGPITE</span>
                    <span className="text-[9px] text-white/60 ml-auto">now</span>
                  </div>
                  <p className="text-white/60 text-[13px] font-semibold mb-0.5">New source added</p>
                  <p className="text-white/60 text-[11px] leading-tight">We are now scraping PPDA Uganda daily.<br/>14 new RFPs found for you.</p>
                </div>
              </div>
            </div>
            
            {/* Phone Hardware Side Buttons */}
            <div className="absolute top-[130px] -left-[8px] w-[2px] h-[20px] bg-[#1a1a1a] rounded-l-md"></div>
            <div className="absolute top-[170px] -left-[8px] w-[2px] h-[40px] bg-[#1a1a1a] rounded-l-md"></div>
            <div className="absolute top-[230px] -left-[8px] w-[2px] h-[40px] bg-[#1a1a1a] rounded-l-md"></div>
            <div className="absolute top-[190px] -right-[8px] w-[2px] h-[60px] bg-[#1a1a1a] rounded-r-md"></div>
          </div>

          {/* Bottom fade */}
          <div className="absolute bottom-0 left-0 right-0 h-[180px] bg-gradient-to-t from-[#f7f7f7] via-[#f7f7f7]/90 to-transparent z-40 pointer-events-none"></div>
        </div>
      </section>

      {/* Social Proof / Trusted By */}
      <section className="py-12 bg-[#f7f7f7]">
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
      </section>

      {/* Feature Showcase — Bachs Architectural Hairline Grid */}
      <section id="features" className="py-16 md:py-24 bg-white border-t border-[#e7e9f0]">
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
      </section>

      {/* Problem / Solution Image-text block — Bachs Hairline Canvas */}
      <section className="py-16 md:py-24 bg-[#f7f8fb] border-t border-[#e7e9f0]">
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
      </section>

      {/* Testimonials — Bachs Hairline 2-Column Split */}
      <section className="py-16 md:py-24 bg-white border-t border-[#e7e9f0]">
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
      </section>

      {/* Pricing — Unified Bachs Split Architectural PricingSection */}
      <section id="pricing" className="py-16 md:py-24 bg-[#f7f8fb] border-t border-[#e7e9f0]">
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
      </section>

      {/* FAQ Section — Critical for AI Overview & Featured Snippets */}
      <section id="faq" className="py-16 md:py-24 bg-white border-t border-[#e7e9f0]">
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
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-[#f7f8fb] border-t border-[#e7e9f0]">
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
      </section>

      </main>

      <SiteFooter />
    </div>
  );
}
