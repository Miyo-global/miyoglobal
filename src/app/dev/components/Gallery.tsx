'use client'

import { Logo } from '@/components/shell/Wordmark'
import { useState } from 'react'
import { Bookmark, Inbox, X } from '@/components/icons'
import { Button, LinkButton } from '@/components/ui/Button'
import { Chip, PayBandChip, SkillBadge, StatusChip, TrustBadge, Overline } from '@/components/ui/Chips'
import { Checkbox, CurrencyInput, Field, Input, Select, Textarea } from '@/components/ui/Field'
import { Banner, Card, EmptyState, Monogram, Skeleton, SkeletonRows } from '@/components/ui/Misc'
import { Sheet } from '@/components/ui/Sheet'
import { Table, TableEmpty, Td, Th, Tr } from '@/components/ui/Table'
import { TimerChip } from '@/components/ui/TimerChip'
import { ToastProvider, useToast } from '@/components/ui/Toast'
import { DemoBanner } from '@/components/ui/DemoBanner'
import { SwipeCard } from '@/components/domain/SwipeCard'
import { RoleCard } from '@/components/domain/RoleCard'
import { ScoreCard } from '@/components/domain/ScoreCard'
import { VideoPlayer } from '@/components/domain/VideoPlayer'
import { Recorder } from '@/components/domain/Recorder'
import { ChatBubble, SystemLine } from '@/components/domain/ChatBubble'
import type { DeckCard, RoleCardView } from '@/lib/views'

const card: DeckCard = {
  candidateId: 'demo',
  displayName: 'Ananya R.',
  firstName: 'Ananya',
  initial: 'A',
  title: 'Senior React Developer',
  headline: 'Frontend lead who ships design systems that product teams actually use',
  city: 'Hyderabad',
  country: 'IN',
  years: 6,
  noticeDays: 30,
  workModes: ['HYBRID'],
  pullQuote: 'I rebuilt our checkout and cut page load from four seconds to under two.',
  pitch: null,
  skills: [
    { name: 'React', level: 5, verifiedBy: 'EXAM', source: 'Exam 91 · 28 Nov 2026' },
    { name: 'TypeScript', level: 4, verifiedBy: 'EXAM', source: 'Exam 84 · 29 Nov 2026' },
    { name: 'Next.js', level: 4, verifiedBy: 'NONE' },
  ],
  scores: [
    {
      id: 's',
      type: 'INTERVIEW',
      label: 'AI interview',
      score: 86,
      verdict: 'STRONG',
      takenAt: '2026-11-30T10:00:00Z',
      reviewed: true,
    },
  ],
  whatIBring: null,
  projectProud: null,
  myJourney: null,
  employerDisplay: 'Payments app, 400 people, Hyderabad',
  experiences: [],
  certificates: [],
  payDisplay: null,
  revealed: false,
  fit: { total: 94, why: ['React verified', 'In budget', 'Hyderabad'], band: 'IN_BAND' },
  interested: true,
  sharesNow: false,
}

const role: RoleCardView = {
  roleId: 'r',
  ref: 'MG-0101',
  title: 'Senior React Developer',
  company: {
    id: 'c',
    name: 'Northbridge Systems',
    monogram: 'NS',
    tier: 'TRUSTED',
    tierTooltip: 'Trusted: GSTIN, MCA and PAN checked on 3 Dec 2026.',
    reliability: 92,
  },
  city: 'Hyderabad',
  country: 'IN',
  workMode: 'HYBRID',
  payRange: '₹24–32 LPA',
  paidInNote: null,
  skills: [
    { name: 'React', required: true, minLevel: 4, mine: true },
    { name: 'TypeScript', required: true, minLevel: 4, mine: true },
    { name: 'Next.js', required: false, minLevel: 1, mine: false },
  ],
  noticeMaxDays: 60,
  summary: 'Build the merchant dashboard that 12,000 retailers use to see payments and payouts.',
  employmentType: 'FULL_TIME',
  responsibilities: [],
  mustHaves: [],
  niceToHaves: [],
}

const TYPE_SCALE: [string, string, string][] = [
  ['font-heading text-display text-primary', 'Public display', 'Display'],
  ['font-heading text-h1 text-primary', 'Page title', 'Workspace heading 1'],
  ['font-heading text-h2 text-primary', 'Section title', 'Section heading 2'],
  ['font-heading text-h3 text-primary', 'Sub-section', 'Heading 3'],
  [
    'font-heading text-quote text-primary',
    'Pull quote',
    '\u201cI made our dashboard usable with a keyboard.\u201d',
  ],
  ['tabular text-stat text-primary', 'Figures', '₹14,750 · AED 1,099'],
  ['text-body-lg text-on-surface', 'Lead', 'Lead paragraph, 19 px'],
  ['text-body-md text-on-surface', 'Body', 'Body text, 16 px'],
  ['text-body-sm text-on-surface', 'Dense body', 'Table cells and dense rows, 15 px'],
  ['text-label-md text-on-surface', 'Label', 'Labels and actions, 15 px'],
  ['text-label-sm text-text-secondary', 'Metadata', 'Secondary metadata only, 14 px'],
]

const COLOURS: [string, string, string][] = [
  ['bg-primary', 'Ink', 'Text, primary actions'],
  ['bg-surface-card', 'White', 'Panels, public pages'],
  ['bg-surface', 'Cloud', 'Workspace background'],
  ['bg-text-secondary', 'Secondary', 'Secondary text'],
  ['bg-outline', 'Rule', 'Rules, panel borders'],
  ['bg-brand-gold', 'Gold', 'Accent action, markers'],
  ['bg-gold-container', 'Gold container', 'Sample pill, active nav'],
  ['bg-success', 'Success', 'Verified, done'],
  ['bg-warning-container', 'Warning', 'Draft, waiting'],
  ['bg-danger-container', 'Danger', 'Errors, destructive'],
  ['bg-info-container', 'Info', 'Notices'],
  ['bg-focus', 'Focus', 'Focus ring'],
]

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 border-t border-outline py-8">
      <h2 className="font-heading text-h2 text-primary">{title}</h2>
      {children}
    </section>
  )
}

function Inner({ serverNow }: { serverNow: string }) {
  const [open, setOpen] = useState(false)
  const toast = useToast()
  const t = new Date(serverNow).getTime()
  return (
    <div className="mx-auto max-w-content px-4 pb-24 sm:px-6">
      <header className="flex items-center justify-between gap-md border-b border-outline pb-lg pt-2xl">
        <div className="flex items-center gap-md">
          <Logo />
          <div>
            <h1 className="font-heading text-h1 text-primary">MIYO Global component library</h1>
            <p className="text-body-sm text-text-secondary">
              Every design-system primitive, domain card, trust indicator and state. Dev only.
            </p>
          </div>
        </div>
        <LinkButton href="/" variant="secondary" size="sm">
          Back to landing
        </LinkButton>
      </header>

      <Section title="Type">
        <p className="text-body-sm text-text-secondary">
          Manrope for headings, names and aligned figures; DM Sans for everything else. Sizes are fluid.
        </p>
        <dl className="divide-y divide-outline rounded-xl border border-outline bg-surface-card">
          {TYPE_SCALE.map(([cls, role, sample]) => (
            <div
              key={cls}
              className="grid gap-xs p-lg sm:grid-cols-[200px_minmax(0,1fr)] sm:items-baseline sm:gap-xl"
            >
              <dt className="text-label-sm text-text-secondary">
                {role}
                <span className="block text-text-secondary">{cls}</span>
              </dt>
              <dd className={`min-w-0 break-words ${cls}`}>{sample}</dd>
            </div>
          ))}
        </dl>
        <p className="font-heading text-display text-primary">
          A shortlist worth <span className="mark">meeting.</span>
        </p>
        <Overline>Match request</Overline>
      </Section>

      <Section title="Colour">
        <ul className="grid grid-cols-2 gap-md sm:grid-cols-4 lg:grid-cols-6">
          {COLOURS.map(([cls, name, use]) => (
            <li key={name} className="overflow-hidden rounded-lg border border-outline bg-surface-card">
              <span className={`block h-16 ${cls}`} aria-hidden />
              <span className="block p-md">
                <span className="block text-label-md text-on-surface">{name}</span>
                <span className="block text-label-sm text-text-secondary">{use}</span>
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Buttons">
        <p className="text-body-sm text-text-secondary">
          Gold accent: the one action a public section asks for. Navy primary: the main action in a workspace.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button variant="primary">Save role</Button>
          <Button variant="accent">Request match</Button>
          <Button variant="secondary">Preview</Button>
          <Button variant="ghost">Edit</Button>
          <Button variant="danger">Decline</Button>
          <Button variant="danger-solid">Close account</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm">Small 40</Button>
          <Button size="md">Medium 46</Button>
          <Button size="lg">Large 54</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" loading>
            Save role
          </Button>
          <Button variant="secondary" disabled>
            Disabled
          </Button>
          <Button variant="accent" disabledReason="Verify your company to request matches.">
            Request match
          </Button>
        </div>
      </Section>

      <Section title="Adaptive layouts">
        <p className="text-body-sm text-text-secondary">
          Work screens: main column and a context rail that stacks under it on phones. The dark rail holds the
          single most important next step.
        </p>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
          <Card>
            <h3 className="text-h3 text-primary">Main column</h3>
            <p className="mt-xs text-body-sm text-text-secondary">
              Rows divided by rules, not grids of cards.
            </p>
          </Card>
          <div className="on-navy rounded-xl bg-primary p-[26px] text-on-primary">
            <h3 className="text-h3 text-on-primary">1 introduction request</h3>
            <p className="mt-xs text-body-sm text-navy-100">Review the role and decide what to share.</p>
            <Button variant="accent" className="mt-lg">
              Review request
            </Button>
          </div>
        </div>
      </Section>

      <Section title="Inputs">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Role title" helper="Up to 70 characters.">
            {(p) => <Input {...p} defaultValue="Senior React Developer" />}
          </Field>
          <Field label="GSTIN" error="That GSTIN has 14 characters. It needs 15.">
            {(p) => <Input {...p} mono defaultValue="36AABCN1234F1Z" />}
          </Field>
          <Field label="Pay from" helper="Lakh per year">
            {(p) => <CurrencyInput {...p} prefix="₹" suffix="LPA" defaultValue="24" />}
          </Field>
          <Field label="Work mode">
            {(p) => (
              <Select {...p} defaultValue="HYBRID">
                <option value="ONSITE">Onsite</option>
                <option value="HYBRID">Hybrid</option>
                <option value="REMOTE">Remote</option>
              </Select>
            )}
          </Field>
          <Field label="Summary" counter={{ value: 84, max: 280 }}>
            {(p) => (
              <Textarea {...p} defaultValue="Build the merchant dashboard that 12,000 retailers use." />
            )}
          </Field>
          <Checkbox label="I understand AI will score this and I can ask for a human review." />
        </div>
      </Section>

      <Section title="Chips and badges">
        <div className="flex flex-wrap gap-2">
          <PayBandChip band="IN_BAND" />
          <PayBandChip band="STRETCH" />
          <PayBandChip band="OUT_OF_BAND" />
          <SkillBadge name="React" source="Exam 91 · 3 Dec 2026" />
          <SkillBadge name="Terraform" source="Checked by MIYO desk" />
          <Chip>30 days notice</Chip>
          <TrustBadge tier="BASIC" />
          <TrustBadge tier="VERIFIED" />
          <TrustBadge tier="TRUSTED" />
          <StatusChip tone="success">Open</StatusChip>
          <StatusChip tone="warning">In review</StatusChip>
          <StatusChip tone="danger">Failed</StatusChip>
          <StatusChip>Draft</StatusChip>
        </div>
      </Section>

      <Section title="Timer chip">
        <div className="flex flex-wrap gap-2">
          <TimerChip
            serverNow={serverNow}
            deadline={new Date(t + 38 * 3600_000 + 12 * 60_000).toISOString()}
            suffix=" left"
          />
          <TimerChip
            serverNow={serverNow}
            deadline={new Date(t + 6 * 3600_000).toISOString()}
            suffix=" left"
          />
          <TimerChip
            serverNow={serverNow}
            deadline={new Date(t + 40 * 60_000).toISOString()}
            suffix=" left"
          />
          <TimerChip serverNow={serverNow} deadline={new Date(t - 60_000).toISOString()} />
        </div>
      </Section>

      <Section title="Banners, toasts, sheets">
        <Banner tone="info">
          Your company is in manual review. You can draft roles; match requests open after approval.
        </Banner>
        <Banner tone="warning" title="A MIYO reviewer is checking your registration">
          The legal name on your GSTIN doesn&apos;t match the name you entered. Expect an answer within one
          working day.
        </Banner>
        <Banner tone="danger">
          We couldn&apos;t save that. Your changes are still on this page. Try again.
        </Banner>
        <Banner tone="success">Verified. Your Trusted badge is live on every role.</Banner>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => toast.show('Role saved as draft.')}>
            Show toast
          </Button>
          <Button variant="secondary" onClick={() => setOpen(true)}>
            Open confirm sheet
          </Button>
        </div>
        <Sheet
          open={open}
          onOpenChange={setOpen}
          title="Request a match"
          description="Request a match with Ananya R.? This uses 1 of your 4 remaining unlocks. She has 48 hours to accept."
          footer={
            <>
              <Button variant="secondary" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button variant="accent" onClick={() => setOpen(false)}>
                Send request
              </Button>
            </>
          }
        />
      </Section>

      <Section title="Swipe card and role card">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="space-y-3">
            <SwipeCard
              card={card}
              watermark="Viewed by Northbridge Systems · 10 Dec 2026"
              draggable={false}
            />
            <div className="flex max-w-[420px] gap-2">
              <Button variant="secondary" full>
                <X size={18} strokeWidth={1.5} /> Pass
              </Button>
              <Button variant="secondary" full>
                <Bookmark size={18} strokeWidth={1.5} /> Shortlist
              </Button>
              <Button variant="accent" full className="flex-col gap-0 py-1">
                Request match
              </Button>
            </div>
          </div>
          <RoleCard role={role} />
        </div>
      </Section>

      <Section title="Video player">
        <div className="grid max-w-[640px] gap-6 sm:grid-cols-2">
          <VideoPlayer
            src={null}
            transcriptFallback="Hi, I am Ananya. I lead frontend at a payments company in Hyderabad."
          />
          <VideoPlayer
            src={null}
            forceState="error"
            watermark="Viewed by Northbridge Systems · 10 Dec 2026"
          />
        </div>
      </Section>

      <Section title="Recorder">
        <div className="max-w-md">
          <Recorder
            prompts={[
              {
                key: 'win',
                label: '1 · A recent win',
                ask: 'Tell us about one thing you shipped or fixed, with a number if you can.',
                maxSec: 20,
              },
              {
                key: 'stack',
                label: '2 · Your stack',
                ask: 'What tools and skills do you use every week?',
                maxSec: 20,
              },
              {
                key: 'availability',
                label: '3 · When you can start',
                ask: 'Your notice period, where you want to work, and what kind of team you want.',
                maxSec: 20,
              },
            ]}
            onComplete={() => toast.show('Takes ready.')}
            onUpload={() => toast.show('Upload picked.')}
          />
        </div>
      </Section>

      <Section title="Score card">
        <div className="grid gap-6 lg:grid-cols-2">
          <ScoreCard
            s={{
              id: 'i',
              type: 'INTERVIEW',
              label: 'AI interview',
              score: 86,
              verdict: 'STRONG',
              takenAt: '2026-11-30T10:00:00Z',
              reviewed: true,
              rubric: [
                {
                  key: 'communication',
                  label: 'Communication',
                  score: 5,
                  evidence: 'I rebuilt our checkout and cut page load from four seconds to under two.',
                },
                {
                  key: 'depth',
                  label: 'Depth of experience',
                  score: 4,
                  evidence: 'I also look after our design system, which forty engineers use.',
                },
                {
                  key: 'problemSolving',
                  label: 'Problem solving',
                  score: 4,
                  evidence: 'We measured every step with real user timings.',
                },
                {
                  key: 'roleFit',
                  label: 'Role fit',
                  score: 4,
                  evidence: 'I am looking for a product team that cares about performance.',
                },
              ],
            }}
            integrity="Integrity: no flags"
          />
          <ScoreCard
            s={{
              id: 'e',
              type: 'EXAM',
              label: 'React exam',
              score: 64,
              verdict: 'MIXED',
              takenAt: '2026-11-25T10:00:00Z',
              reviewed: false,
            }}
            integrity="Integrity: 1 flag sent for human review"
            pending
          />
        </div>
      </Section>

      <Section title="Chat">
        <div className="max-w-xl space-y-3 rounded-md border border-outline bg-surface p-4">
          <SystemLine>Match made on 10 Dec, 14:20 IST. Reply by 12 Dec, 14:20 IST.</SystemLine>
          <ChatBubble mine={false} time="14:31 IST" sender="Arjun Mehta">
            Hi Ananya, Arjun here. Free for 30 minutes this week?
          </ChatBubble>
          <ChatBubble mine time="14:32 IST" seen="14:33 IST">
            Thursday or Friday after 3 pm works.
          </ChatBubble>
          <ChatBubble mine time="14:35 IST" failed>
            Sending a link now.
          </ChatBubble>
        </div>
      </Section>

      <Section title="Tables, empty, loading">
        <Table label="Sample">
          <thead>
            <tr>
              <Th>Company</Th>
              <Th>Status</Th>
              <Th num>Score</Th>
            </tr>
          </thead>
          <tbody>
            <Tr>
              <Td>Northbridge Systems</Td>
              <Td>
                <StatusChip tone="success">Verified</StatusChip>
              </Td>
              <Td num>80</Td>
            </Tr>
            <TableEmpty cols={3}>No companies waiting. Last case cleared 2 h ago by Yusuf Rahman.</TableEmpty>
          </tbody>
        </Table>
        <SkeletonRows rows={3} />
        <Card>
          <EmptyState icon={Inbox} action={<Button variant="primary">Create a role</Button>}>
            No roles yet. A role takes about 4 minutes and decides who appears in your deck.
          </EmptyState>
        </Card>
        <div className="flex items-center gap-3">
          <Monogram text="A" />
          <Skeleton className="h-6 w-40" />
        </div>
      </Section>

      <Section title="Demo banner">
        <DemoBanner name="Kavya Reddy" role="RECRUITER" org="Northbridge Systems" />
      </Section>
    </div>
  )
}

export function Gallery({ serverNow }: { serverNow: string }) {
  return (
    <ToastProvider>
      <Inner serverNow={serverNow} />
    </ToastProvider>
  )
}
