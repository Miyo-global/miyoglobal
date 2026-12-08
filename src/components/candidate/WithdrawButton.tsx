"use client";

import { withdrawApplication } from "@/app/candidate/actions";

/** Withdrawing cannot be undone, so the browser asks once before the form is sent. */
export function WithdrawButton({ id }: { id: string }) {
  return (
    <form action={withdrawApplication} onSubmit={(e) => !confirm("Withdraw this application? This cannot be undone.") && e.preventDefault()}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="w-full px-4 py-2.5 rounded-DEFAULT border border-error text-error font-label text-label-md hover:bg-error-container">
        Withdraw Application
      </button>
    </form>
  );
}
