"use client";

import { useEffect, useState } from "react";
import { JobModal } from "@/components/referrals/JobModal";
import { RoleList } from "@/components/referrals/RoleList";
import type { Role } from "@/components/referrals/types";
import { ApplyForm, readDraft, type Viewer } from "./ApplyForm";

/** Open roles (left) and the application form (right). Picking a role opens its description and fills the form's role. */
export function ApplySection({ roles, live, viewer, privacy }: { roles: Role[]; live: boolean; viewer: Viewer; privacy: React.ReactNode }) {
  const [selectedId, setSelectedId] = useState("");
  const [modalRole, setModalRole] = useState<Role | null>(null);
  // Back from sign-in with a half-filled form. Read before the form (a child) restores and clears the draft.
  const [resuming] = useState(() => typeof window !== "undefined" && readDraft() !== null);
  const selected = roles.find((r) => r.id === selectedId) ?? null;
  const realRoles = roles.some((r) => r.pickable);

  const open = (r: Role) => {
    if (r.pickable) setSelectedId(r.id);
    setModalRole(r);
  };

  // Share links (/apply?job=DM053#apply-form) preselect the role and open its description.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wanted = params.get("job");
    if (!wanted) return;
    const r = roles.find((x) => x.pickable && (x.ref === wanted || x.id === wanted));
    if (!r) return;
    const t = setTimeout(() => {
      setSelectedId(r.id);
      if (!resuming) setModalRole(r);
    }, 0);
    return () => clearTimeout(t);
  }, [roles, resuming]);

  const chooseRole = () => {
    const list = document.getElementById("open-roles");
    if (!list) return;
    list.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    list.focus({ preventScroll: true });
  };

  const continueForm = () => requestAnimationFrame(() => document.getElementById("apply-name")?.focus());

  return (
    <div className="max-w-7xl mx-auto px-5 xl:px-10 flex flex-col gap-12">
      <div className="flex flex-col gap-4">
        <span className="font-label text-label-sm uppercase text-on-surface-variant">Open roles</span>
        <h2 className="font-headline text-headline-sm text-on-surface">Find your role</h2>
        {!realRoles && (
          <p className="p-5 rounded-lg bg-surface-container-low border border-outline-variant font-body text-body-sm text-on-surface-variant">
            {live ? "There are no open roles on the board today." : "We could not load the open roles just now."} You can still send us your CV and we will contact you when a suitable role opens.
          </p>
        )}
        {roles.length ? <RoleList roles={roles} selectedId={selectedId} onOpen={open} formName="application" /> : null}
      </div>

      <div id="application" className="scroll-mt-24 w-full max-w-4xl mx-auto p-6 sm:p-8 rounded-lg bg-surface-container-low border border-outline-variant">
        <span className="font-label text-label-sm uppercase text-on-surface-variant">Apply</span>
        <h2 className="font-headline text-headline-sm text-on-surface mt-1 mb-2">Your application</h2>
        <p className="font-body text-body-sm text-on-surface-variant mb-6">Pick a role from the list, or send your CV without one and we will match you to future roles.</p>
        <ApplyForm selected={selected} hasRoles={realRoles} onClearSelection={() => setSelectedId("")} onChooseRole={chooseRole} roles={roles} viewer={viewer} onSelect={setSelectedId} privacy={privacy} />
      </div>

      <JobModal role={modalRole} selected={Boolean(modalRole && modalRole.id === selectedId)} onClose={() => setModalRole(null)} onRefer={continueForm} mode="apply" />
    </div>
  );
}
