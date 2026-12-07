"use client";

/** Last-resort error page (the root layout itself failed). Plain markup: no shared CSS is guaranteed here. */
export default function GlobalError() {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "48px 24px", maxWidth: 640, margin: "0 auto", lineHeight: 1.6 }}>
        <h1 style={{ fontWeight: 400, fontSize: 40 }}>Something went wrong.</h1>
        <p>Please try again in a moment. If the problem continues, email staffing@miyoglobal.com.</p>
        <p>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- the router may be the thing that failed */}
          <a href="/">Back to the home page</a>
        </p>
      </body>
    </html>
  );
}
