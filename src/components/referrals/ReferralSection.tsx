"use client";

import { useEffect, useState } from "react";
import { CONTACT_EMAIL } from "@/content/site";
import { JobModal } from "./JobModal";
import { ReferralForm } from "./ReferralForm";
import { RoleList } from "./RoleList";
import type { Role } from "./types";

const FIELDS = ["referrerName", "referrerContact", "referrerPhone", "candidateName", "candidateEmail", "candidatePhone", "resume"];

function Notice({ live }: { live: boolean }) {
  return (
    <div className="flex items-start gap-3 p-5 rounded-lg bg-surface-container-low border border-outline-variant">
      <div className="flex flex-col gap-2 font-body text-body-sm text-on-surface-variant">
        <p className="font-headline text-title-md text-on-surface">{live ? "No open positions right now" : "Open positions are not available at the moment"}</p>
        <p>
          {live
            ? "There are no live mandates on the board today. Please check back soon, or email us and we will tell you when something opens."
            : "We could not load the list of open mandates just now. Please try again later, or email us the candidate's details and the role you have in mind."}
        </p>
        <p>
          <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Referral")}`} className="font-label text-label-md text-primary underline underline-offset-4 hover:no-underline">
            {CONTACT_EMAIL}
          </a>
        </p>
      </div>
    </div>
  );
}

/** Open mandates (left) and the referral form (right). Picking a role opens its description and fills the form's position. */
export function ReferralSection({ roles, live }: { roles: Role[]; live: boolean }) {
  const [selectedId, setSelectedId] = useState("");
  const [modalRole, setModalRole] = useState<Role | null>(null);
  const selected = roles.find((r) => r.id === selectedId) ?? null;
  const realRoles = roles.some((r) => r.pickable);

  const open = (r: Role) => {
    if (r.pickable) setSelectedId(r.id);
    setModalRole(r);
  };

  // Share links (/referrals?job=DM053#referral-form) preselect the role and open its description.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("job");
    if (!wanted) return;
    const r = roles.find((x) => x.pickable && (x.ref === wanted || x.id === wanted));
    if (!r) return;
    // After hydration, so the dialog opens on a settled page.
    const t = setTimeout(() => {
      setSelectedId(r.id);
      setModalRole(r);
    }, 0);
    return () => clearTimeout(t);
  }, [roles]);

  const chooseRole = () => {
    const list = document.getElementById("open-roles");
    if (!list) return;
    list.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    list.focus({ preventScroll: true });
  };

  const continueForm = () => {
    const next = FIELDS.map((n) => document.getElementById(n) as HTMLInputElement | null).find((el) => el && !el.value) ?? document.getElementById("referrerName");
    // After the dialog has finished closing and handed focus back.
    requestAnimationFrame(() => next?.focus());
  };

  return (
    <div className="max-w-7xl mx-auto px-5 xl:px-10 flex flex-col gap-12">
      <div className="flex flex-col gap-4">
        <span className="font-label text-label-sm uppercase text-on-surface-variant">Open mandates</span>
        <h2 className="font-headline text-headline-sm text-on-surface">Select an open position</h2>
        {!realRoles && <Notice live={live} />}
        {roles.length ? <RoleList roles={roles} selectedId={selectedId} onOpen={open} /> : null}
      </div>

      <div className="w-full max-w-4xl mx-auto p-6 sm:p-8 rounded-lg bg-surface-container-low border border-outline-variant">
        <span className="font-label text-label-sm uppercase text-on-surface-variant">Submit a referral</span>
        <h2 className="font-headline text-headline-sm text-on-surface mt-1 mb-2">Refer a candidate</h2>
        <p className="font-body text-body-sm text-on-surface-variant mb-6">Positions are pulled live from our open mandates. All fields are required.</p>
        <ReferralForm selected={selected} hasRoles={realRoles} onClearSelection={() => setSelectedId("")} onChooseRole={chooseRole} roles={roles} onSelect={setSelectedId} />
      </div>

      <JobModal role={modalRole} selected={Boolean(modalRole && modalRole.id === selectedId)} onClose={() => setModalRole(null)} onRefer={continueForm} />
    </div>
  );
}
