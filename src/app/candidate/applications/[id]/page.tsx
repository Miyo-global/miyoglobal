import Link from "next/link";
import { notFound } from "next/navigation";
import { respondToOffer } from "@/app/candidate/actions";
import { StatusBadge } from "@/components/candidate/AppTable";
import { WithdrawButton } from "@/components/candidate/WithdrawButton";
import { Icon } from "@/components/ui/Icon";
import { fmtDate, fmtDateTime, fmtSlotRange, workModeLabel, type ApplicationDetail } from "@/lib/portal";
import { portal } from "@/server/ats";

export const dynamic = "force-dynamic";

const card = "p-6 rounded-lg bg-surface border border-outline-variant flex flex-col";
const OFFER_MSG: Record<string, string> = { accepted: "Offer accepted.", declined: "Offer declined. Our recruitment team has been notified.", expired: "This offer has expired." };

export default async function ApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[\w-]{1,80}$/.test(id)) notFound();
  const r = await portal<ApplicationDetail>(`/api/site/portal/applications/${id}`);
  if (r.status === 404) notFound();
  if (!r.data) throw new Error(`ats: portal/applications returned ${r.status}`);
  const { application: a, timeline, interviews, messages, offer, documents } = r.data;
  const mode = workModeLabel(a.workMode);
  const where = [a.location, mode && `(${mode})`].filter(Boolean).join(" ");

  return (
    <>
      <header className="sticky top-0 z-40 bg-surface border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <Link href="/candidate" className="font-label text-label-md text-on-surface inline-flex items-center gap-2">
            <Icon name="arrow_back" className="size-[18px]" />
            <span>Back to Candidate Dashboard</span>
          </Link>
          <span className="font-label text-label-sm text-on-surface-variant tabular-nums">{a.code}</span>
        </div>
      </header>
      <main id="main" className="flex-1 py-10">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 flex flex-col gap-6">
            <div className={`${card} sm:flex-row sm:items-center justify-between gap-4`}>
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-variant">
                  Application ID: {a.code} · Job {a.ref}
                </span>
                <h1 className="font-headline text-headline-sm text-on-surface mt-1">{a.title}</h1>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Applied {fmtDate(a.appliedAt)}
                  {where && ` · ${where}`}
                </p>
              </div>
              <StatusBadge status={a.status} label={a.statusLabel} className="px-3.5 py-1.5 self-start sm:self-center" />
            </div>

            <section className={`${card} gap-5`}>
              <h2 className="font-headline text-title-lg text-on-surface">Application Timeline</h2>
              <ol className="flex flex-col gap-4 border-l-2 border-outline-variant pl-5 ml-2">
                {timeline.map((t, i) => (
                  <li key={i} className="flex flex-col gap-0.5">
                    <span className="font-label text-label-md text-on-surface">{t.label}</span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      {fmtDate(t.at)}
                      {t.detail && ` · ${t.detail}`}
                    </span>
                  </li>
                ))}
              </ol>
            </section>

            {interviews.length > 0 && (
              <section className={`${card} gap-4`}>
                <h2 className="font-headline text-title-lg text-on-surface">Scheduled Interview</h2>
                {interviews.map((i) => (
                  <div key={i.id} className="p-4 rounded-DEFAULT bg-surface-container-low border border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="font-headline text-title-md text-on-surface">{i.title}</p>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {fmtSlotRange(i.startsAt, i.endsAt)} · {i.mode}
                      </p>
                    </div>
                    {i.joinUrl && /^https:\/\//.test(i.joinUrl) && (
                      <a href={i.joinUrl} target="_blank" rel="noopener noreferrer" className="px-4 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md">
                        Join Meeting
                      </a>
                    )}
                  </div>
                ))}
              </section>
            )}

            {messages.length > 0 && (
              <section className={`${card} gap-4`}>
                <h2 className="font-headline text-title-lg text-on-surface">Recruiter Communications</h2>
                {messages.map((m, i) => (
                  <div key={i} className="p-4 rounded-DEFAULT bg-surface-container-low border border-outline-variant flex flex-col gap-2">
                    <div className="flex justify-between gap-3 font-body text-body-sm">
                      <strong className="text-on-surface">{m.from}</strong>
                      <span className="text-on-surface-variant">{fmtDateTime(m.at)}</span>
                    </div>
                    <p className="font-body text-body-sm text-on-surface-variant whitespace-pre-line">{m.text}</p>
                  </div>
                ))}
              </section>
            )}
          </div>

          <aside className="lg:col-span-4 flex flex-col gap-6">
            <div className={`${card} gap-4`}>
              <h2 className="font-headline text-title-lg text-on-surface">Offer Management</h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                When an offer is released for your application, you can review the offer letter and accept or decline directly here.
              </p>
              {offer && OFFER_MSG[offer.status] && (
                <div role="status" className="p-3 rounded-DEFAULT bg-success-container text-on-success-container font-body text-body-sm">
                  {OFFER_MSG[offer.status]}
                </div>
              )}
              {offer?.canRespond && (
                <form action={respondToOffer} className="grid grid-cols-2 gap-3">
                  <input type="hidden" name="id" value={a.id} />
                  <button name="decision" value="accept" type="submit" className="px-4 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-sm">
                    Accept Offer
                  </button>
                  <button name="decision" value="decline" type="submit" className="px-4 py-2 rounded-DEFAULT bg-surface border border-outline-variant text-on-surface font-label text-label-sm">
                    Decline
                  </button>
                </form>
              )}
            </div>

            {documents.length > 0 && (
              <div className={`${card} gap-3`}>
                <h2 className="font-headline text-title-md text-on-surface">Submitted Documents</h2>
                {documents.map((d) => (
                  <div key={d.id} className="flex items-center justify-between gap-3 p-3 rounded-DEFAULT bg-surface-container-low border border-outline-variant font-body text-body-sm">
                    <a href={`/candidate/documents/${encodeURIComponent(d.id)}`} className="hover:underline break-all">
                      {d.name}
                    </a>
                    <span className="text-on-surface-variant capitalize">{d.status}</span>
                  </div>
                ))}
              </div>
            )}

            {a.status !== "closed" && a.status !== "hired" && (
              <div className={`${card} gap-3`}>
                <h2 className="font-headline text-title-md text-on-surface">Manage Application</h2>
                <WithdrawButton id={a.id} />
              </div>
            )}
          </aside>
        </div>
      </main>
    </>
  );
}
