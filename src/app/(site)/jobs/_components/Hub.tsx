import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { ButtonLink, CtaSlab, FraudNotice, PageHero, RoleTable } from "@/components/ui";
import { HUB_COPY } from "@/content/jobs";
import { MIN_REAL_FOR_HUB, type Job } from "@/lib/jobs";
import { defineMeta, pageGraph, type PageDef } from "@/lib/meta";
import type { Board } from "@/server/job-board";
import { fit, fitDescription } from "./fit";
import { JobStrips } from "./JobStrips";
import { BoardNotices } from "./Notices";

export type HubDef = { kind: "sector" | "location"; slug: string; name: string };

/** Hubs are indexable only with at least three real (non-sample) roles (spec 11.7). */
export const MIN_REAL_FOR_INDEX = MIN_REAL_FOR_HUB;

export function hubDef(h: HubDef, jobs: Job[]): PageDef {
  const path = `/jobs/${h.kind}/${h.slug}`;
  const isRemote = h.slug === "remote";
  const title =
    h.kind === "sector"
      ? fit([`${h.name} Jobs in India & the UAE | MIYO Global`, `${h.name} Jobs: Open Roles | MIYO Global`, `${h.name} Jobs and Open Roles in India & UAE | MIYO Global`, `Open ${h.name} Jobs and Roles in India & the UAE | MIYO Global`], 50, 60)
      : isRemote
        ? "Remote Jobs: Open Roles You Can Do Remotely | MIYO Global"
        : fit([`Jobs in ${h.name}: Open Roles | MIYO Global`, `Jobs in ${h.name}: Open Roles and Vacancies | MIYO Global`, `Jobs in ${h.name}: Search Open Roles Today | MIYO Global`, `Jobs in ${h.name}, India and UAE: Open Roles | MIYO Global`], 50, 60);
  const description = fitDescription(
    h.kind === "sector"
      ? `Open ${h.name.toLowerCase()} roles from MIYO Global in India and the UAE. See the location, type and level of each role and apply with your CV.`
      : isRemote
        ? "Open remote roles from MIYO Global. See the sector, type and level of each role and apply with your CV in a few minutes."
        : `Open roles in ${h.name} from MIYO Global. See the sector, type and level of each role and apply with your CV in a few minutes.`,
    ["Or register once to hear about new roles.", "Updated as mandates open."],
  );
  const real = jobs.filter((j) => !j.isSample).length;
  return {
    path,
    title,
    description,
    crumbs: [
      { name: "Jobs", href: "/jobs" },
      { name: h.name, href: path },
    ],
    og: { title: h.kind === "sector" ? `${h.name} roles` : `Roles in ${h.name}`, eyebrow: "Jobs" },
    noindex: real < MIN_REAL_FOR_INDEX || undefined,
    type: "CollectionPage",
  };
}

export const hubMetadata = (h: HubDef, jobs: Job[]): Metadata => defineMeta(hubDef(h, jobs));

export function Hub({ h, jobs, board }: { h: HubDef; jobs: Job[]; board: Board }) {
  const def = hubDef(h, jobs);
  const query = h.kind === "sector" ? `?sector=${h.slug}` : `?location=${h.slug}`;
  const itemList = {
    "@type": "ItemList",
    "@id": `${def.path}#roles`,
    numberOfItems: jobs.length,
    itemListElement: jobs.filter((j) => !j.isSample).map((j, i) => ({ "@type": "ListItem", position: i + 1, name: j.title, url: `/jobs/${j.slug}` })),
  };
  return (
    <>
      <JsonLd data={pageGraph(def, jobs.some((j) => !j.isSample) ? [itemList] : [])} />
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, ...def.crumbs!]}
        eyebrow={h.kind === "sector" ? "Roles by sector" : "Roles by city"}
        title={h.kind === "sector" ? <>{h.name} <em>roles.</em></> : h.slug === "remote" ? <>Remote <em>roles.</em></> : <>Roles in <em>{h.name}.</em></>}
        lead={h.kind === "sector" ? HUB_COPY.sectorLead(h.name) : HUB_COPY.cityLead(h.name)}
        aside={
          <div className="jobs-hero-count">
            <p className="num jobs-hero-num">{jobs.length}</p>
            <p className="mono muted">{jobs.length === 1 ? "Open role" : "Open roles"}</p>
          </div>
        }
      />
      <section className="section jobs-board" aria-labelledby="hub-results">
        <div className="wrap">
          <BoardNotices board={board} listed={jobs} />
          <div className="jobs-hub-head">
            <h2 id="hub-results" className="h3">
              {jobs.length ? `${jobs.length} open ${jobs.length === 1 ? "role" : "roles"}` : "No open roles here right now"}
            </h2>
            <ButtonLink href={`/jobs${query}`} variant="ghost">
              Refine with filters
            </ButtonLink>
          </div>
          {jobs.length ? (
            <RoleTable jobs={jobs} caption={`Open roles: ${h.name}`} showSector={h.kind !== "sector"} />
          ) : (
            <div className="jobs-empty">
              <p className="muted">{HUB_COPY.emptyText}</p>
              <div className="row">
                <ButtonLink href="/jobs" variant="secondary">
                  See all roles
                </ButtonLink>
                <ButtonLink href="/candidates/register">Register interest</ButtonLink>
              </div>
            </div>
          )}
          <div className="jobs-fraud">
            <FraudNotice />
          </div>
        </div>
      </section>
      <JobStrips jobs={board.jobs} />
      <CtaSlab
        title="Not seeing the right role?"
        text="Register your CV once. When a role fits your experience, a recruiter gets in touch to talk it through."
        primary={{ href: "/candidates/register", label: "Register your CV" }}
        secondary={{ href: "/jobs", label: "Search all roles" }}
      />
    </>
  );
}
