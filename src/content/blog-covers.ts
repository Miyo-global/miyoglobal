/**
 * Static blog covers, keyed by post slug. They take precedence over the cover set in Studio,
 * so the blog shows the same covers on every environment (staging has no media bucket).
 * Illustrative, AI-generated images supplied by MIYO on 2026-12-07; swap for real photos when available.
 * Files: public/images/blog/<slug>.webp (1600x900) and public/images/blog/og/<slug>.jpg (1200x630).
 */
export type StaticCover = { url: string; ogUrl: string; alt: string; width: number; height: number };

const ALT: Record<string, string> = {
  "end-to-end-recruitment": "A navy notebook and gold pen beside a curved path of stones, illustrating a hiring process",
  "gcc-in-hyderabad": "A city skyline at dusk seen from a high office window",
  "contract-to-hire": "An abstract gold crescent on a navy background",
  "contract-staffing": "A professional typing on a laptop beside a notepad and pen",
  "staffing-companies": "A row of navy blocks with one gold block standing out",
  "global-capability-centres": "A large open-plan office floor in a modern capability centre",
  "what-is-staffing": "Two professionals meeting at a table in an office overlooking a city",
};

export const BLOG_COVERS: Record<string, StaticCover> = Object.fromEntries(
  Object.entries(ALT).map(([slug, alt]) => [
    slug,
    { url: `/images/blog/${slug}.webp`, ogUrl: `/images/blog/og/${slug}.jpg`, alt, width: 1600, height: 900 },
  ]),
);
