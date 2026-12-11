import Link from 'next/link'
import { PublicHeader } from '@/components/shell/PublicShell'
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Bookmark,
  Building,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Eye,
  EyeOff,
  FileCheck,
  Handshake,
  KeyRound,
  Lock,
  LockOpen,
  MessageSquareQuote,
  PauseCircle,
  Play,
  Scale,
  Send,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  User,
  UserCheck,
  UserCog,
  Video,
  X,
} from '@/components/icons'
import { PreviewTabs } from './PreviewTabs'

export const metadata = { title: 'Hiring in India and the UAE' }

export default function Landing() {
  return (
    <>
      <PublicHeader />
      <main id="main" className="flex-1">
        <section className="py-4xl border-b border-outline">
          <div className="max-w-[1280px] mx-auto px-xl grid grid-cols-1 lg:grid-cols-12 gap-3xl items-center">
            <div className="lg:col-span-6 flex flex-col gap-xl">
              <span className="font-mono text-mono-sm text-on-gold-container uppercase tracking-wider">
                VIDEO-FIRST HIRING · INDIA &amp; UAE
              </span>
              <h1 className="font-headline text-display-lg text-primary text-balance">
                Meet the person behind the resume.
              </h1>
              <p className="text-body-md text-text-secondary max-w-prose text-pretty">
                MIYO Global helps companies discover skilled professionals through 60-second video pitches,
                verified skills and mutual-interest matching. Candidates stay in control of when their contact
                details are shared.
              </p>
              <div className="flex flex-wrap items-center gap-md">
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-sm bg-primary text-on-primary hover:bg-secondary-navy rounded px-xl py-md min-h-[44px] transition-colors duration-state-change"
                >
                  <span className="text-label-lg">Start hiring</span>
                  <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-sm bg-surface-card text-primary border border-outline hover:bg-surface-container rounded px-xl py-md min-h-[44px] transition-colors duration-state-change"
                >
                  <span className="text-label-lg">Find your next role</span>
                </Link>
              </div>
              <ul className="grid grid-cols-2 gap-md pt-md border-t border-outline">
                <li className="flex items-center gap-sm text-body-sm text-on-surface">
                  <CheckCircle2 className="size-4 text-success shrink-0" strokeWidth={1.75} aria-hidden />
                  <span>Free for candidates</span>
                </li>
                <li className="flex items-center gap-sm text-body-sm text-on-surface">
                  <KeyRound
                    className="size-4 text-on-gold-container shrink-0"
                    strokeWidth={1.75}
                    aria-hidden
                  />
                  <span>5 free match requests every month</span>
                </li>
                <li className="flex items-center gap-sm text-body-sm text-on-surface">
                  <ShieldCheck
                    className="size-4 text-on-gold-container shrink-0"
                    strokeWidth={1.75}
                    aria-hidden
                  />
                  <span>Verified employers</span>
                </li>
                <li className="flex items-center gap-sm text-body-sm text-on-surface">
                  <Lock className="size-4 text-primary shrink-0" strokeWidth={1.75} aria-hidden />
                  <span>Private until you match</span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-6 flex flex-col gap-lg">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-xs bg-surface-container text-text-secondary px-sm py-xs rounded-sm font-mono text-mono-sm">
                  <Eye className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden />
                  Sample recruiter deck view · Pre-match privacy active
                </span>
              </div>

              <article className="bg-surface-card border border-outline rounded-lg p-xl shadow-sm flex flex-col gap-lg">
                <div className="flex items-start justify-between gap-md">
                  <div>
                    <div className="flex items-center gap-sm">
                      <h2 className="text-title-lg text-primary">Ananya R.</h2>
                      <span className="inline-flex items-center gap-xs bg-gold-container text-on-gold-container px-sm py-xs rounded-sm text-label-sm">
                        <BadgeCheck
                          className="w-3.5 h-3.5 text-on-gold-container"
                          strokeWidth={1.75}
                          aria-hidden
                        />
                        Verified React
                      </span>
                    </div>
                    <p className="text-body-sm text-text-secondary">
                      Senior React Developer · Hyderabad · 6 yrs exp
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-mono-lg text-primary tabular-nums">92%</div>
                    <div className="text-label-sm text-text-secondary">Role fit score</div>
                  </div>
                </div>

                <div className="relative rounded-md overflow-hidden border border-outline bg-deep-navy">
                  <div className="w-full h-56 bg-deep-navy" aria-hidden="true"></div>
                  <div className="bg-deep-navy text-on-deep-navy px-lg py-md flex flex-col gap-sm">
                    <div className="flex items-center justify-between gap-md">
                      <div className="flex items-center gap-sm">
                        <button
                          type="button"
                          aria-label="Play sample pitch"
                          className="w-8 h-8 rounded-full bg-brand-gold text-on-brand-gold flex items-center justify-center"
                        >
                          <Play className="size-4" strokeWidth={1.75} aria-hidden />
                        </button>
                        <span className="font-mono text-mono-sm tabular-nums">0:42 / 1:00</span>
                      </div>
                      <span className="text-label-sm text-brand-gold">Captions on</span>
                    </div>
                    <p className="text-body-sm text-on-deep-navy">
                      &#34;Led the checkout migration to React 18, cutting time-to-interactive by 38% across
                      mobile web.&#34;
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-sm">
                  <span className="inline-flex items-center gap-xs bg-success-container text-on-success-container px-sm py-xs rounded-sm text-label-sm">
                    <Check className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden />
                    In-Band salary
                  </span>
                  <span className="inline-flex items-center gap-xs bg-surface-container text-on-surface px-sm py-xs rounded-sm font-mono text-mono-sm">
                    <Calendar className="w-3.5 h-3.5 text-text-secondary" strokeWidth={1.75} aria-hidden />
                    30 days notice
                  </span>
                  <span className="inline-flex items-center gap-xs bg-info-container text-on-info-container px-sm py-xs rounded-sm font-mono text-mono-sm">
                    React Exam: 91/100
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-sm pt-md border-t border-outline">
                  <button
                    type="button"
                    className="inline-flex items-center justify-center gap-xs bg-surface-card text-text-secondary border border-outline hover:bg-surface-container rounded py-sm min-h-[44px] text-label-lg"
                  >
                    <X className="size-4" strokeWidth={1.75} aria-hidden />
                    Pass
                  </button>
                  <button
                    type="button"
                    className="inline-flex items-center justify-center gap-xs bg-surface-card text-primary border border-outline hover:bg-surface-container rounded py-sm min-h-[44px] text-label-lg"
                  >
                    <Bookmark className="size-4" strokeWidth={1.75} aria-hidden />
                    Shortlist
                  </button>
                  <button
                    type="button"
                    className="inline-flex items-center justify-center gap-xs bg-primary text-on-primary hover:bg-secondary-navy rounded py-sm min-h-[44px] text-label-lg"
                  >
                    <Send className="size-4" strokeWidth={1.75} aria-hidden />
                    Request match
                  </button>
                </div>
              </article>

              <div className="bg-surface-card border border-outline rounded-md p-lg flex flex-wrap items-center justify-between gap-lg">
                <div className="flex min-w-0 items-center gap-md">
                  <div className="w-10 h-10 rounded bg-primary text-on-primary flex items-center justify-center font-headline text-title-md shrink-0">
                    MF
                  </div>
                  <div>
                    <div className="flex items-center gap-sm">
                      <span className="text-label-lg text-primary font-semibold">
                        Meridian FinTech (Sample)
                      </span>
                      <span className="inline-flex items-center gap-xs bg-gold-container text-on-gold-container px-sm py-xs rounded-sm text-label-sm">
                        Verified · 96% Reliability
                      </span>
                    </div>
                    <p className="text-body-sm text-text-secondary font-mono tabular-nums">
                      ₹24,00,000 – ₹32,00,000 · 48h reply SLA
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-xs text-success text-label-md shrink-0">
                  <Handshake className="size-4" strokeWidth={1.75} aria-hidden />
                  Mutual match ready
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="py-section border-b border-outline bg-surface-card">
          <div className="max-w-[1280px] mx-auto px-xl">
            <div className="max-w-2xl mb-3xl">
              <h2 className="font-headline text-display-md text-primary mb-md">
                Less searching. More meaningful conversations.
              </h2>
              <p className="text-body-md text-text-secondary">
                Replace keyword-stuffed PDFs and cold outreach with structured evidence and transparent
                expectations.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-xl">
              <article className="bg-surface border border-outline rounded-md p-xl flex flex-col gap-lg">
                <div className="w-10 h-10 rounded bg-primary text-on-primary flex items-center justify-center">
                  <Video className="size-5" strokeWidth={1.75} aria-hidden />
                </div>
                <div className="flex flex-col gap-sm">
                  <h3 className="text-title-md text-primary">See candidates speak about their work.</h3>
                  <p className="text-body-sm text-text-secondary">
                    Three guided 20-second prompts cover a recent win, core stack, and start date.
                  </p>
                </div>
                <div className="mt-auto bg-surface-card border border-outline rounded-sm p-md font-mono text-mono-sm text-text-secondary">
                  01 Recent win · 02 Stack · 03 Start
                </div>
              </article>
              <article className="bg-surface border border-outline rounded-md p-xl flex flex-col gap-lg">
                <div className="w-10 h-10 rounded bg-primary text-on-primary flex items-center justify-center">
                  <Award className="size-5" strokeWidth={1.75} aria-hidden />
                </div>
                <div className="flex flex-col gap-sm">
                  <h3 className="text-title-md text-primary">Review demonstrated skills.</h3>
                  <p className="text-body-sm text-text-secondary">
                    Domain exams and rubric-scored interviews published at the candidate&#39;s discretion.
                  </p>
                </div>
                <div className="mt-auto bg-surface-card border border-outline rounded-sm p-md flex items-center justify-between font-mono text-mono-sm">
                  <span className="text-primary">React Exam</span>
                  <span className="text-success">91 / 100</span>
                </div>
              </article>
              <article className="bg-surface border border-outline rounded-md p-xl flex flex-col gap-lg">
                <div className="w-10 h-10 rounded bg-primary text-on-primary flex items-center justify-center">
                  <Scale className="size-5" strokeWidth={1.75} aria-hidden />
                </div>
                <div className="flex flex-col gap-sm">
                  <h3 className="text-title-md text-primary">Match on salary and availability.</h3>
                  <p className="text-body-sm text-text-secondary">
                    Employers post exact ranges; candidates see pay upfront without exposing private
                    expectations.
                  </p>
                </div>
                <div className="mt-auto bg-success-container text-on-success-container rounded-sm px-md py-sm text-label-sm flex items-center justify-between">
                  <span>In-Band Salary</span>
                  <span className="font-mono text-mono-sm">30d notice</span>
                </div>
              </article>
              <article className="bg-surface border border-outline rounded-md p-xl flex flex-col gap-lg">
                <div className="w-10 h-10 rounded bg-primary text-on-primary flex items-center justify-center">
                  <UserCheck className="size-5" strokeWidth={1.75} aria-hidden />
                </div>
                <div className="flex flex-col gap-sm">
                  <h3 className="text-title-md text-primary">Connect when both sides are interested.</h3>
                  <p className="text-body-sm text-text-secondary">
                    Contact details stay private until the candidate accepts your match request.
                  </p>
                </div>
                <div className="mt-auto bg-gold-container text-on-gold-container rounded-sm px-md py-sm text-label-sm flex items-center gap-xs">
                  <LockOpen className="w-3.5 h-3.5 text-on-gold-container" strokeWidth={1.75} aria-hidden />
                  <span>Mutual consent reveal</span>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="py-section border-b border-outline">
          <div className="max-w-[1280px] mx-auto px-xl">
            <div className="max-w-2xl mb-3xl">
              <h2 className="font-headline text-display-md text-primary mb-md">How MIYO Global works</h2>
              <p className="text-body-md text-text-secondary">
                Two focused paths designed around evidence, clarity, and mutual consent.
              </p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2xl">
              <div
                id="for-candidates"
                className="bg-surface-card border border-outline rounded-md p-2xl flex flex-col gap-xl"
              >
                <div className="flex items-center justify-between border-b border-outline pb-lg">
                  <div>
                    <span className="font-mono text-mono-sm text-on-gold-container uppercase tracking-wider">
                      Always free
                    </span>
                    <h3 className="font-headline text-headline-md text-primary mt-xs">For candidates</h3>
                  </div>
                  <User className="size-6 text-primary" strokeWidth={1.75} aria-hidden />
                </div>
                <ol className="flex flex-col gap-lg">
                  <li className="flex items-start gap-md">
                    <span className="w-7 h-7 rounded-full bg-primary text-on-primary font-mono text-mono-sm flex items-center justify-center shrink-0">
                      1
                    </span>
                    <div>
                      <p className="text-label-lg text-primary font-semibold">Create your profile</p>
                      <p className="text-body-sm text-text-secondary">
                        Add your role family, skills, notice period, and private expected pay.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-md">
                    <span className="w-7 h-7 rounded-full bg-primary text-on-primary font-mono text-mono-sm flex items-center justify-center shrink-0">
                      2
                    </span>
                    <div>
                      <p className="text-label-lg text-primary font-semibold">Record your 60-second pitch</p>
                      <p className="text-body-sm text-text-secondary">
                        Answer three 20-second guided prompts with editable captions.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-md">
                    <span className="w-7 h-7 rounded-full bg-primary text-on-primary font-mono text-mono-sm flex items-center justify-center shrink-0">
                      3
                    </span>
                    <div>
                      <p className="text-label-lg text-primary font-semibold">Prove your skills</p>
                      <p className="text-body-sm text-text-secondary">
                        Complete skill exams and AI-scored interviews; choose which scores to publish.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-md">
                    <span className="w-7 h-7 rounded-full bg-primary text-on-primary font-mono text-mono-sm flex items-center justify-center shrink-0">
                      4
                    </span>
                    <div>
                      <p className="text-label-lg text-primary font-semibold">Discover relevant roles</p>
                      <p className="text-body-sm text-text-secondary">
                        Browse verified employers with exact salary ranges in India and the UAE.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-md">
                    <span className="w-7 h-7 rounded-full bg-brand-gold text-on-brand-gold font-mono text-mono-sm flex items-center justify-center shrink-0">
                      5
                    </span>
                    <div>
                      <p className="text-label-lg text-primary font-semibold">
                        Accept a match and start talking
                      </p>
                      <p className="text-body-sm text-text-secondary">
                        Review the match request within 48 hours, reveal your details, and schedule
                        interviews.
                      </p>
                    </div>
                  </li>
                </ol>
              </div>

              <div
                id="for-employers"
                className="bg-surface-card border border-outline rounded-md p-2xl flex flex-col gap-xl"
              >
                <div className="flex items-center justify-between border-b border-outline pb-lg">
                  <div>
                    <span className="font-mono text-mono-sm text-on-gold-container uppercase tracking-wider">
                      5 free unlocks / month
                    </span>
                    <h3 className="font-headline text-headline-md text-primary mt-xs">For employers</h3>
                  </div>
                  <Building2 className="size-6 text-primary" strokeWidth={1.75} aria-hidden />
                </div>
                <ol className="flex flex-col gap-lg">
                  <li className="flex items-start gap-md">
                    <span className="w-7 h-7 rounded-full bg-primary text-on-primary font-mono text-mono-sm flex items-center justify-center shrink-0">
                      1
                    </span>
                    <div>
                      <p className="text-label-lg text-primary font-semibold">Verify your company</p>
                      <p className="text-body-sm text-text-secondary">
                        Complete India (GSTIN/CIN) or UAE (Trade Licence) registration checks.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-md">
                    <span className="w-7 h-7 rounded-full bg-primary text-on-primary font-mono text-mono-sm flex items-center justify-center shrink-0">
                      2
                    </span>
                    <div>
                      <p className="text-label-lg text-primary font-semibold">
                        Post a role with a salary range
                      </p>
                      <p className="text-body-sm text-text-secondary">
                        Define required skills, work mode, and an exact compensation band.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-md">
                    <span className="w-7 h-7 rounded-full bg-primary text-on-primary font-mono text-mono-sm flex items-center justify-center shrink-0">
                      3
                    </span>
                    <div>
                      <p className="text-label-lg text-primary font-semibold">
                        Discover ranked candidate pitches
                      </p>
                      <p className="text-body-sm text-text-secondary">
                        Pass or shortlist candidates for free while reviewing 60-second pitches and fit
                        reasons.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-md">
                    <span className="w-7 h-7 rounded-full bg-primary text-on-primary font-mono text-mono-sm flex items-center justify-center shrink-0">
                      4
                    </span>
                    <div>
                      <p className="text-label-lg text-primary font-semibold">Request a match</p>
                      <p className="text-body-sm text-text-secondary">
                        Spend one unlock to send a match request with a personal note.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-md">
                    <span className="w-7 h-7 rounded-full bg-brand-gold text-on-brand-gold font-mono text-mono-sm flex items-center justify-center shrink-0">
                      5
                    </span>
                    <div>
                      <p className="text-label-lg text-primary font-semibold">Interview and hire</p>
                      <p className="text-body-sm text-text-secondary">
                        Reply within 48 hours of acceptance, propose interview slots, and track through your
                        pipeline.
                      </p>
                    </div>
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </section>

        <PreviewTabs />
        <section className="py-section border-b border-outline">
          <div className="max-w-[1280px] mx-auto px-xl grid grid-cols-1 lg:grid-cols-12 gap-3xl items-center">
            <div className="lg:col-span-5 flex flex-col gap-lg">
              <h2 className="font-headline text-display-md text-primary">
                Your work comes first. Your details stay yours.
              </h2>
              <ul className="flex flex-col gap-md text-body-md text-on-surface">
                <li className="flex items-start gap-sm">
                  <Shield className="size-5 text-primary shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden />
                  <span>Candidate names and contact details are partially concealed before a match.</span>
                </li>
                <li className="flex items-start gap-sm">
                  <Handshake className="size-5 text-primary shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden />
                  <span>Only consented matches reveal full identity.</span>
                </li>
                <li className="flex items-start gap-sm">
                  <PauseCircle
                    className="size-5 text-primary shrink-0 mt-0.5"
                    strokeWidth={1.75}
                    aria-hidden
                  />
                  <span>Candidates can pause their profiles at any time.</span>
                </li>
                <li className="flex items-start gap-sm">
                  <Building className="size-5 text-primary shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden />
                  <span>Companies undergo registration checks before publishing roles.</span>
                </li>
                <li className="flex items-start gap-sm">
                  <EyeOff className="size-5 text-primary shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden />
                  <span>Candidates control the publication of assessment results.</span>
                </li>
                <li className="flex items-start gap-sm">
                  <Clock className="size-5 text-primary shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden />
                  <span>Recruiters have 48 hours to make their first reply after matching.</span>
                </li>
              </ul>
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-xl">
              <div className="bg-surface-card border border-outline rounded-md p-xl flex flex-col gap-md">
                <div className="flex items-center justify-between border-b border-outline pb-md">
                  <span className="text-label-md text-text-secondary">Before a match</span>
                  <span className="inline-flex items-center gap-xs bg-surface-container text-on-surface px-sm py-xs rounded-sm text-label-sm">
                    <Lock className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden />
                    Concealed
                  </span>
                </div>
                <h3 className="text-title-lg text-primary">Ananya R.</h3>
                <p className="text-body-sm text-text-secondary">Senior React Developer · Hyderabad</p>
                <div className="flex flex-col gap-sm pt-sm text-body-sm">
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Current employer</span>
                    <span>Series B FinTech</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Expected pay</span>
                    <span className="text-success font-medium">In-Band</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Email &amp; phone</span>
                    <span className="text-text-secondary">Hidden</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Full resume</span>
                    <span className="text-text-secondary">Hidden</span>
                  </div>
                </div>
              </div>
              <div className="bg-surface-card border-2 border-brand-gold rounded-md p-xl flex flex-col gap-md">
                <div className="flex items-center justify-between border-b border-outline pb-md">
                  <span className="text-label-md text-on-gold-container font-semibold">After a match</span>
                  <span className="inline-flex items-center gap-xs bg-success-container text-on-success-container px-sm py-xs rounded-sm text-label-sm">
                    <LockOpen className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden />
                    Consented
                  </span>
                </div>
                <h3 className="text-title-lg text-primary">Ananya Rao</h3>
                <p className="text-body-sm text-text-secondary">Senior React Developer · Hyderabad</p>
                <div className="flex flex-col gap-sm pt-sm text-body-sm">
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Current employer</span>
                    <span className="text-primary font-medium">PayGrid India (Sample)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Email</span>
                    <span className="font-mono text-mono-sm">ananya.rao@example.in</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Phone</span>
                    <span className="font-mono text-mono-sm">+91 98XXX XXXXX</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Full resume</span>
                    <span className="text-primary underline">Available</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-section border-b border-outline bg-surface-card">
          <div className="max-w-[1280px] mx-auto px-xl grid grid-cols-1 lg:grid-cols-12 gap-3xl items-center">
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-lg">
              <article className="bg-surface border border-outline rounded-md p-xl flex flex-col gap-md">
                <div className="flex items-center justify-between">
                  <span className="text-label-sm text-text-secondary">AI Interview Score Card (Sample)</span>
                  <span className="bg-success-container text-on-success-container px-sm py-xs rounded-sm text-label-sm">
                    Published
                  </span>
                </div>
                <div className="font-mono text-display-md text-primary tabular-nums">
                  88<span className="text-title-md text-text-secondary">/100</span>
                </div>
                <p className="text-label-lg text-success">Strong Pass · System Design &amp; React</p>
                <div className="border-t border-outline pt-md flex flex-col gap-xs text-body-sm text-text-secondary">
                  <p>
                    <strong className="text-on-surface">Evidence:</strong> Clearly explained hydration
                    bottlenecks and state colocation trade-offs in Q2 &amp; Q4.
                  </p>
                </div>
              </article>
              <article className="bg-surface border border-outline rounded-md p-xl flex flex-col gap-md">
                <div className="flex items-center justify-between">
                  <span className="text-label-sm text-text-secondary">Skill Exam Result (Sample)</span>
                  <span className="bg-gold-container text-on-gold-container px-sm py-xs rounded-sm text-label-sm">
                    Verified
                  </span>
                </div>
                <div className="font-mono text-display-md text-primary tabular-nums">
                  91<span className="text-title-md text-text-secondary">/100</span>
                </div>
                <p className="text-label-lg text-primary">React &amp; TypeScript Assessment</p>
                <div className="border-t border-outline pt-md flex flex-col gap-xs text-body-sm text-text-secondary">
                  <p>20-minute proctored exam · Candidate chose to publish this score to employers.</p>
                </div>
              </article>
            </div>
            <div className="lg:col-span-6 flex flex-col gap-lg">
              <h2 className="font-headline text-display-md text-primary">
                Evidence-based assessments, controlled by the candidate.
              </h2>
              <p className="text-body-md text-text-secondary">
                MIYO separates <strong>Assessment Scores</strong> (objective skill exam and interview
                evidence) from <strong>Role Fit Scores</strong> (how a candidate aligns with a specific
                job&#39;s skills, salary band, and notice period). Hiring decisions always stay with
                people—never automated rejections.
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-md text-body-sm text-on-surface">
                <li className="flex items-center gap-sm">
                  <FileCheck className="size-4 text-primary" strokeWidth={1.75} aria-hidden />
                  Skill-specific assessments
                </li>
                <li className="flex items-center gap-sm">
                  <MessageSquareQuote className="size-4 text-primary" strokeWidth={1.75} aria-hidden />
                  Evidence-based interview feedback
                </li>
                <li className="flex items-center gap-sm">
                  <SlidersHorizontal className="size-4 text-primary" strokeWidth={1.75} aria-hidden />
                  Candidate-controlled score visibility
                </li>
                <li className="flex items-center gap-sm">
                  <UserCog className="size-4 text-primary" strokeWidth={1.75} aria-hidden />
                  Human review when requested
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="py-section border-b border-outline">
          <div className="max-w-[1280px] mx-auto px-xl">
            <div className="max-w-2xl mb-3xl">
              <h2 className="font-headline text-display-md text-primary mb-md">
                Verified employers and transparent reliability
              </h2>
              <p className="text-body-md text-text-secondary">
                Every company completes corporate domain and regional registry checks before publishing roles
                or requesting matches.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-xl mb-2xl">
              <div className="bg-surface-card border border-outline rounded-md p-xl flex flex-col gap-md">
                <span className="inline-flex w-fit items-center gap-xs bg-surface-container text-on-surface px-sm py-xs rounded-sm text-label-sm">
                  Basic
                </span>
                <h3 className="text-title-md text-primary">Corporate email verified</h3>
                <p className="text-body-sm text-text-secondary">
                  Work domain confirmed. Limited access until business registration is verified.
                </p>
              </div>
              <div className="bg-surface-card border border-outline rounded-md p-xl flex flex-col gap-md">
                <span className="inline-flex w-fit items-center gap-xs bg-info-container text-on-info-container px-sm py-xs rounded-sm text-label-sm">
                  <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden />
                  Verified
                </span>
                <h3 className="text-title-md text-primary">Registry &amp; entity checked</h3>
                <p className="text-body-sm text-text-secondary">
                  India (GSTIN, CIN, LLPIN, PAN, DPIIT, Udyam) or UAE (Trade Licence, DET / Free-zone,
                  D-U-N-S) confirmed.
                </p>
              </div>
              <div className="bg-surface-card border border-brand-gold rounded-md p-xl flex flex-col gap-md">
                <span className="inline-flex w-fit items-center gap-xs bg-gold-container text-on-gold-container px-sm py-xs rounded-sm text-label-sm">
                  <ShieldCheck
                    className="w-3.5 h-3.5 text-on-gold-container"
                    strokeWidth={1.75}
                    aria-hidden
                  />
                  Trusted
                </span>
                <h3 className="text-title-md text-primary">High Reliability &amp; full checks</h3>
                <p className="text-body-sm text-text-secondary">
                  Consistent 48-hour first replies across matches over the last 90 days.
                </p>
              </div>
            </div>
            <div className="bg-surface-card border border-outline rounded-md p-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-lg">
              <div className="flex flex-col gap-xs">
                <span className="text-label-md text-on-gold-container">What Reliability Score means</span>
                <p className="text-body-md text-primary">
                  The share of matches where a company replied within 48 hours during the last 90 days.
                </p>
              </div>
              <div className="font-mono text-mono-lg text-primary tabular-nums shrink-0">96% · 48h SLA</div>
            </div>
          </div>
        </section>

        <section className="py-section border-b border-outline bg-surface-card">
          <div className="max-w-[1280px] mx-auto px-xl">
            <div className="max-w-2xl mb-3xl">
              <h2 className="font-headline text-display-md text-primary mb-md">
                Built for skilled professionals across functions
              </h2>
              <p className="text-body-md text-text-secondary">
                Sample roles from verified employers in India and the UAE. Roles are matched directly rather
                than listed on an open public board.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-xl">
              <article className="bg-surface border border-outline rounded-md p-xl flex flex-col gap-sm">
                <span className="text-label-sm text-on-gold-container">Engineering &amp; technology</span>
                <h3 className="text-title-md text-primary">Staff Backend Engineer</h3>
                <p className="text-body-sm text-text-secondary font-mono tabular-nums">
                  Bengaluru · ₹38L – ₹48L · Hybrid
                </p>
              </article>
              <article className="bg-surface border border-outline rounded-md p-xl flex flex-col gap-sm">
                <span className="text-label-sm text-on-gold-container">Data &amp; analytics</span>
                <h3 className="text-title-md text-primary">Lead Analytics Engineer</h3>
                <p className="text-body-sm text-text-secondary font-mono tabular-nums">
                  Dubai · AED 22,000 – 28,000/mo
                </p>
              </article>
              <article className="bg-surface border border-outline rounded-md p-xl flex flex-col gap-sm">
                <span className="text-label-sm text-on-gold-container">Design</span>
                <h3 className="text-title-md text-primary">Principal Product Designer</h3>
                <p className="text-body-sm text-text-secondary font-mono tabular-nums">
                  Mumbai · ₹32L – ₹42L · Hybrid
                </p>
              </article>
              <article className="bg-surface border border-outline rounded-md p-xl flex flex-col gap-sm">
                <span className="text-label-sm text-on-gold-container">Logistics &amp; operations</span>
                <h3 className="text-title-md text-primary">Supply Chain Operations Manager</h3>
                <p className="text-body-sm text-text-secondary font-mono tabular-nums">
                  Abu Dhabi · AED 18,000 – 24,000/mo
                </p>
              </article>
              <article className="bg-surface border border-outline rounded-md p-xl flex flex-col gap-sm">
                <span className="text-label-sm text-on-gold-container">Healthcare</span>
                <h3 className="text-title-md text-primary">Clinical Operations Specialist</h3>
                <p className="text-body-sm text-text-secondary font-mono tabular-nums">
                  Delhi NCR · ₹18L – ₹24L · On-site
                </p>
              </article>
              <article className="bg-surface border border-outline rounded-md p-xl flex flex-col gap-sm">
                <span className="text-label-sm text-on-gold-container">Other professional roles</span>
                <h3 className="text-title-md text-primary">Senior FP&amp;A Controller</h3>
                <p className="text-body-sm text-text-secondary font-mono tabular-nums">
                  Dubai · AED 24,000 – 30,000/mo
                </p>
              </article>
            </div>
          </div>
        </section>

        <section id="miyo-select" className="py-section bg-primary text-on-primary">
          <div className="max-w-[1280px] mx-auto px-xl grid grid-cols-1 lg:grid-cols-12 gap-3xl items-center">
            <div className="lg:col-span-6 flex flex-col gap-xl">
              <span className="font-mono text-mono-sm text-brand-gold uppercase tracking-wider">
                MIYO SELECT · MANAGED RECRUITMENT
              </span>
              <h2 className="font-headline text-display-md text-on-primary">
                Need a shortlist, not another hiring tool?
              </h2>
              <ol className="flex flex-col gap-md text-body-md text-on-primary">
                <li className="flex items-start gap-sm">
                  <span className="font-mono text-brand-gold">01.</span>
                  <span>Tell MIYO what you need in a brief.</span>
                </li>
                <li className="flex items-start gap-sm">
                  <span className="font-mono text-brand-gold">02.</span>
                  <span>MIYO&#39;s own recruiters screen and contact relevant professionals.</span>
                </li>
                <li className="flex items-start gap-sm">
                  <span className="font-mono text-brand-gold">03.</span>
                  <span>Receive a ranked shortlist of 3–5 interested, consented candidates.</span>
                </li>
                <li className="flex items-start gap-sm">
                  <span className="font-mono text-brand-gold">04.</span>
                  <span>Receive the shortlist within seven days.</span>
                </li>
                <li className="flex items-start gap-sm">
                  <span className="font-mono text-brand-gold">05.</span>
                  <span>Begin interviews with support from the MIYO Desk.</span>
                </li>
              </ol>
              <div className="bg-secondary-navy rounded-md p-lg flex flex-wrap items-center justify-between gap-md">
                <div>
                  <div className="font-mono text-mono-lg text-brand-gold tabular-nums">
                    ₹25,000 + GST · AED 1,099 + VAT
                  </div>
                  <div className="text-body-sm text-on-secondary-navy">
                    Per role · Current PRD defaults pending business confirmation
                  </div>
                </div>
                <Link
                  href="/pricing"
                  className="inline-flex items-center justify-center bg-brand-gold text-on-brand-gold rounded px-xl py-md min-h-[44px] text-label-lg font-semibold"
                >
                  Explore MIYO Select
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6 bg-surface-card text-on-surface-card rounded-md p-2xl flex flex-col gap-lg">
              <div className="flex items-center justify-between border-b border-outline pb-md">
                <span className="text-title-md text-primary">Sample 7-day delivery tracker</span>
                <span className="bg-gold-container text-on-gold-container px-sm py-xs rounded-sm font-mono text-mono-sm">
                  Day 5 of 7
                </span>
              </div>
              <div className="flex flex-col gap-sm">
                <div className="flex items-center justify-between p-md bg-surface rounded border border-outline">
                  <div>
                    <span className="font-mono text-mono-sm text-on-gold-container">#1</span>
                    <span className="text-label-lg text-primary font-semibold ml-sm">Kavya Reddy</span>
                    <span className="text-body-sm text-text-secondary ml-sm">· Consented</span>
                  </div>
                  <span className="font-mono text-mono-sm text-success">94% Fit</span>
                </div>
                <div className="flex items-center justify-between p-md bg-surface rounded border border-outline">
                  <div>
                    <span className="font-mono text-mono-sm text-on-gold-container">#2</span>
                    <span className="text-label-lg text-primary font-semibold ml-sm">Mohammed Aslam</span>
                    <span className="text-body-sm text-text-secondary ml-sm">· Consented</span>
                  </div>
                  <span className="font-mono text-mono-sm text-success">91% Fit</span>
                </div>
                <div className="flex items-center justify-between p-md bg-surface rounded border border-outline">
                  <div>
                    <span className="font-mono text-mono-sm text-on-gold-container">#3</span>
                    <span className="text-label-lg text-primary font-semibold ml-sm">Sneha Iyer</span>
                    <span className="text-body-sm text-text-secondary ml-sm">· Consented</span>
                  </div>
                  <span className="font-mono text-mono-sm text-success">89% Fit</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="pricing" className="py-section border-b border-outline bg-surface-card">
          <div className="max-w-[1280px] mx-auto px-xl">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-lg mb-3xl">
              <div className="max-w-2xl">
                <h2 className="font-headline text-display-md text-primary mb-md">
                  Simple, unlock-based pricing
                </h2>
                <p className="text-body-md text-text-secondary">
                  Candidates always use MIYO for free. For companies: passing and shortlisting are free—one
                  unlock means one match request.
                </p>
              </div>
              <Link
                href="/pricing"
                className="inline-flex items-center justify-center bg-primary text-on-primary rounded px-xl py-md min-h-[44px] text-label-lg shrink-0"
              >
                Compare plans
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-xl">
              <div className="bg-surface border border-outline rounded-md p-xl flex flex-col gap-sm">
                <h3 className="text-title-md text-primary">Free Trial</h3>
                <p className="font-mono text-headline-md text-primary tabular-nums">5 unlocks/mo</p>
                <p className="text-body-sm text-text-secondary">1 open role · 1 seat · ₹0 / AED 0</p>
              </div>
              <div className="bg-surface border border-outline rounded-md p-xl flex flex-col gap-sm">
                <h3 className="text-title-md text-primary">Growth</h3>
                <p className="font-mono text-headline-md text-primary tabular-nums">50 unlocks/mo</p>
                <p className="text-body-sm text-text-secondary">3 open roles · 2 seats · ₹12,500 / AED 549</p>
              </div>
              <div className="bg-surface border border-outline rounded-md p-xl flex flex-col gap-sm">
                <h3 className="text-title-md text-primary">Team</h3>
                <p className="font-mono text-headline-md text-primary tabular-nums">250 unlocks/mo</p>
                <p className="text-body-sm text-text-secondary">
                  10 open roles · 5 seats · ₹42,000 / AED 1,849
                </p>
              </div>
              <div className="bg-surface border border-outline rounded-md p-xl flex flex-col gap-sm">
                <h3 className="text-title-md text-primary">Enterprise</h3>
                <p className="font-mono text-headline-md text-primary tabular-nums">Custom</p>
                <p className="text-body-sm text-text-secondary">Custom roles, seats, and unlock allowance.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-section border-b border-outline">
          <div className="max-w-[900px] mx-auto px-xl">
            <h2 className="font-headline text-display-md text-primary mb-2xl">Frequently asked questions</h2>
            <div className="divide-y divide-outline border-y border-outline bg-surface-card rounded-md px-xl">
              <details className="py-lg group" open>
                <summary className="flex items-center justify-between cursor-pointer text-title-md text-primary list-none">
                  <span>What is a 60-second pitch?</span>
                  <ChevronDown className="size-5 text-text-secondary" strokeWidth={1.75} aria-hidden />
                </summary>
                <p className="text-body-md text-text-secondary mt-sm">
                  A guided recording made of three 20-second prompts—a recent win, your core stack, and when
                  you can start—with editable captions.
                </p>
              </details>
              <details className="py-lg">
                <summary className="flex items-center justify-between cursor-pointer text-title-md text-primary list-none">
                  <span>Is MIYO free for candidates?</span>
                  <ChevronDown className="size-5 text-text-secondary" strokeWidth={1.75} aria-hidden />
                </summary>
                <p className="text-body-md text-text-secondary mt-sm">
                  Yes. All candidate features—profile creation, pitch recording, assessments, job discovery,
                  and matching—are 100% free.
                </p>
              </details>
              <details className="py-lg">
                <summary className="flex items-center justify-between cursor-pointer text-title-md text-primary list-none">
                  <span>What is an unlock?</span>
                  <ChevronDown className="size-5 text-text-secondary" strokeWidth={1.75} aria-hidden />
                </summary>
                <p className="text-body-md text-text-secondary mt-sm">
                  One unlock equals one match request sent to a candidate. Passing and shortlisting candidates
                  are always free.
                </p>
              </details>
              <details className="py-lg">
                <summary className="flex items-center justify-between cursor-pointer text-title-md text-primary list-none">
                  <span>Can employers see my contact information?</span>
                  <ChevronDown className="size-5 text-text-secondary" strokeWidth={1.75} aria-hidden />
                </summary>
                <p className="text-body-md text-text-secondary mt-sm">
                  No. Before a match, employers only see your first name, last initial, and general employer
                  descriptors. Full contact details are revealed only after you accept a match.
                </p>
              </details>
              <details className="py-lg">
                <summary className="flex items-center justify-between cursor-pointer text-title-md text-primary list-none">
                  <span>How are companies verified?</span>
                  <ChevronDown className="size-5 text-text-secondary" strokeWidth={1.75} aria-hidden />
                </summary>
                <p className="text-body-md text-text-secondary mt-sm">
                  Companies must register with a verified corporate email domain and pass regional
                  registration checks (such as GSTIN/CIN in India or Trade Licence in the UAE).
                </p>
              </details>
              <details className="py-lg">
                <summary className="flex items-center justify-between cursor-pointer text-title-md text-primary list-none">
                  <span>How are assessment scores generated?</span>
                  <ChevronDown className="size-5 text-text-secondary" strokeWidth={1.75} aria-hidden />
                </summary>
                <p className="text-body-md text-text-secondary mt-sm">
                  Skill exams are graded against technical rubrics, and video interviews include structured,
                  evidence-based feedback tied directly to your answers.
                </p>
              </details>
              <details className="py-lg">
                <summary className="flex items-center justify-between cursor-pointer text-title-md text-primary list-none">
                  <span>Can I request a human review?</span>
                  <ChevronDown className="size-5 text-text-secondary" strokeWidth={1.75} aria-hidden />
                </summary>
                <p className="text-body-md text-text-secondary mt-sm">
                  Yes. Any candidate can request a human review of an assessment result directly from their
                  score breakdown screen.
                </p>
              </details>
              <details className="py-lg">
                <summary className="flex items-center justify-between cursor-pointer text-title-md text-primary list-none">
                  <span>What happens if a match expires?</span>
                  <ChevronDown className="size-5 text-text-secondary" strokeWidth={1.75} aria-hidden />
                </summary>
                <p className="text-body-md text-text-secondary mt-sm">
                  Candidates have 48 hours to respond to a match request. After a match is accepted,
                  recruiters have 48 hours to send their first reply.
                </p>
              </details>
              <details className="py-lg">
                <summary className="flex items-center justify-between cursor-pointer text-title-md text-primary list-none">
                  <span>How does MIYO Select work?</span>
                  <ChevronDown className="size-5 text-text-secondary" strokeWidth={1.75} aria-hidden />
                </summary>
                <p className="text-body-md text-text-secondary mt-sm">
                  MIYO&#39;s own recruiters source, screen, and confirm interest from 3–5 matching candidates
                  and deliver your shortlist within 7 days.
                </p>
              </details>
              <details className="py-lg">
                <summary className="flex items-center justify-between cursor-pointer text-title-md text-primary list-none">
                  <span>Does MIYO operate in India and the UAE?</span>
                  <ChevronDown className="size-5 text-text-secondary" strokeWidth={1.75} aria-hidden />
                </summary>
                <p className="text-body-md text-text-secondary mt-sm">
                  Yes. India (INR, 18% GST, IST) and the UAE (AED, 5% VAT, GST/UAE time) are our primary
                  markets.
                </p>
              </details>
            </div>
          </div>
        </section>

        <section className="py-section bg-surface-card">
          <div className="max-w-[900px] mx-auto px-xl text-center flex flex-col items-center gap-xl">
            <h2 className="font-headline text-display-md text-primary">
              Your next hire starts with a conversation.
            </h2>
            <div className="flex flex-wrap items-center justify-center gap-md">
              <Link
                href="/login"
                className="inline-flex items-center justify-center bg-primary text-on-primary hover:bg-secondary-navy rounded px-xl py-md min-h-[44px] text-label-lg"
              >
                Start hiring
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center bg-surface-card text-primary border border-outline hover:bg-surface-container rounded px-xl py-md min-h-[44px] text-label-lg"
              >
                Create a candidate profile
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}
