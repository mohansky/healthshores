# Handoff — HealthShores site

Last updated: 30 December 2026. Live at https://www.healthshores.com (apex redirects via a second custom domain; also https://healthshores.mohansky.workers.dev).

## Picking this up on another machine

- **Code**: `git clone https://github.com/mohansky/healthshores.git` (or `git pull`). Use a real clone: a GitHub ZIP download has no `.git`, `.gitignore` or `.npmrc`.
- **Machines**: work moved from Windows to a Linux machine (Omarchy) on 3 December 2026. That machine has a git checkout, `gh` logged in (it handles `git push`), and Wrangler logged in.
- **Files not in git:** these are gitignored or untracked, so copy them over or recreate them.
  - `.env.local`: `SITE_URL=https://www.healthshores.com`, `PUBLIC_GTM_ID=GTM-P4KGG7LF`, `PUBLIC_TURNSTILE_SITE_KEY=0x4AAAAAAF5nhUCnAB1eymys`. All three values are public.
  - `.dev.vars`: local-only Worker secrets: `RESEND_API_KEY`, plus optionally `TURNSTILE_SECRET_KEY`, `RESEND_FROM_EMAIL` and `RESEND_TO_EMAIL`. Get the key from the Resend dashboard and never commit it.
  - `PRODUCT.md` (not copied to the Linux machine, so it may only exist on the Windows one), `.claude/` (Impeccable skill and hooks) and `.impeccable/` (saved critique) are untracked. Copy them if you want the design tooling and product context; otherwise reinstall with `npx impeccable install`.
- **Setup**: `pnpm install`, then `npx wrangler login`, then `gh auth login` (answer Yes to "Authenticate Git"). Neither login carries across machines. `pnpm-workspace.yaml` already approves the native build scripts (esbuild, sharp, workerd, tailwind oxide).
- **Commands**: `pnpm dev`, `pnpm build`, `npx wrangler deploy`. Pushing to GitHub does not deploy. Every deploy is a manual `wrangler deploy`.

## How it's built

- Astro 5 static site with `@astrojs/cloudflare`, deployed as a Worker with an assets binding. Only `/api/contact` runs on demand.
- Content lives in `src/content/global/site.yaml` (site info, nav, contact, `mapUrl` for the office address) and `src/content/sections/homepage.yaml` (all homepage copy, including the treatments and hospitals sections, plus the hidden testimonials). Treatments are in `src/content/treatments.yaml` (one entry per speciality: name, search `description` of at most 155 characters (the build fails if longer), one-liner, intro, procedures, reports to send, optional legal note; list order is site order). The schema is in `src/content/config.ts`.
- Hero background: no photo. `src/components/Hero.astro` has a moving gradient (four blurred blobs in the logo colours, CSS transform animation, still under reduced motion, with a dark scrim behind the text), and `src/lib/heroGlobe.ts` draws an orthographic globe (centred on the Indian Ocean) with dotted routes from 21 cities (Africa, the Gulf and the Middle East, plus Dhaka, Kathmandu, Yangon and Bangkok to the east) to Bengaluru. The dashes flow towards India in CSS. The globe is first drawn at build time from `world-atlas` data with `d3-geo` and `topojson-client` (devDependencies), so the page shows plain SVG straight away. On screens 1024px and wider, a 1.2 KB script waits until the page is idle, then loads the globe module (about 31 KB gzipped) and sways the globe 7° either side over 36 seconds, at 30fps, pausing when the hero is off screen. Reduced motion and smaller screens get no script work and still lines. Sway amount and speed are `AMPLITUDE` and `PERIOD` in the `<script>` of `Hero.astro`. To change the cities, destination or globe angle, edit the lists at the top of `heroGlobe.ts`. The routes show only from 1024px up; smaller screens get the gradient plus a faint partial globe. Gradient speed and colour strength are set in the `<style>` block of `Hero.astro`.
- Styling uses Tailwind 4 and Starwind; the tokens are in `src/styles/starwind.css`, including `--brand-teal`, `--brand-lime` and `--brand-green` (the logo colours, used by the header and footer logo and the hero gradient). Fonts are self-hosted variable Manrope (headings) and Work Sans (body).
- Dark mode follows the visitor's system setting; there is no toggle, by choice. The dark colours are in the `@media (prefers-color-scheme: dark)` block of `starwind.css`, and `dark:` utilities use the same media query. The footer gets its own override there (deep teal in dark mode). The hero, CTA bands and 404 page are dark in both modes. To preview, switch your OS to dark or use DevTools > Rendering > prefers-color-scheme.
- Treatments: `Treatments.astro` (homepage list), `src/pages/treatments/index.astro` (overview) and `src/pages/treatments/[id].astro` (one page per entry, generated at build), sharing `TreatmentList.astro`. Adding an entry to `treatments.yaml` adds its page, its sitemap entry and its homepage link. Treatment pages link to `/?treatment=<id>#contact`; the enquiry form starts the message with that treatment's name and then removes the parameter from the address bar. The treatments pages pass `breadcrumbs` to `Layout`, which `Head.astro` emits as BreadcrumbList structured data.
- Navigation: page links (Treatments, Blog) get `aria-current="page"` on their pages at build time; homepage `#anchor` links get it from the scroll-spy.
- Partner hospitals: `Hospitals.astro`, data under `hospitals` in `homepage.yaml`. Each item takes an optional `logo` (a file in `src/assets/hospitals/`); without one, the hospital's name shows in its tile. When shown, it appears on the homepage and, compact, on the treatments pages. **Currently hidden** (`hospitals.show: false`, at the owner's request on 30 December 2026). To bring it back, set `show: true` and uncomment the "Which hospitals do you work with?" FAQ in `homepage.yaml`; both spots have notes.
- Logos: the client's source files are `src/assets/hs-logo-w-tagline.svg` (stacked) and `src/assets/hs-logo-wide-w-tagline.svg` (wide, not used yet). Their text is live text in Arial and URW Gothic, which most devices lack, so the site uses `src/components/icons/IconHSLogoTagline.astro`: the stacked logo with its text converted to outlines (from Liberation Sans, metric-identical to Arial, and URW Gothic) and the viewBox cropped to the artwork. Its colours are props; the footer passes a light wordmark because the logo's green is unreadable on the dark footer. The wide logo can't be used in the 80px header: its tagline would be 5–7px tall.
- Header: the mark, the site name, and `site.tagline` from `site.yaml` underneath (brand green in light mode, lime in dark mode).
- The hero has the logo symbol as a 7% watermark, centred on the top-left corner of the text block (which starts at the tagline).
- Contact form flow: `src/components/Contact.astro` posts to `src/pages/api/contact.ts`, which runs:
  1. zod validation;
  2. a honeypot check (`company` field);
  3. Cloudflare Turnstile verification on the server;
  4. a send via Resend.
- Runtime secrets are read from `locals.runtime.env`, never `import.meta.env`.
- Cloudflare config (`wrangler.jsonc`):
  - `vars`: `RESEND_FROM_EMAIL` and `RESEND_TO_EMAIL`, a comma-separated recipient list.
  - Secrets, set with `wrangler secret put`: `RESEND_API_KEY` and `TURNSTILE_SECRET_KEY`.
  - Custom domains for `www` and the apex, with `workers_dev: true`.

## Done

- Contact details: info@healthshores.com, +91 98453 50837, and WhatsApp on the same number.
- Custom domains healthshores.com and www, with canonical URLs and the sitemap on www. The sitemap is at `/sitemap-index.xml`, ready to submit in Search Console.
- SEO: per-page titles and descriptions, 1200×630 OG images, JSON-LD, trailing slashes.
- Legal pages `/privacy/`, `/terms/` and `/disclaimer/`. The privacy page covers India's DPDP Act, Cloudflare, Resend and Google Analytics/Ads.
- Contact form security: Resend key moved to Cloudflare secrets, Turnstile, honeypot, consent checkbox, server-side validation. I tested it live and enquiries arrive.
- Analytics: GTM is loaded with the standard snippet; Partytown was removed.
- Placeholder testimonials and social links are hidden. Blog post dates are spread out.
- Repo renamed to `mohansky/healthshores`; the tsconfig `baseUrl` warning is fixed.
- Removed the unverified "Post-Treatment Cost Guarantee" claim from the medical-cost-comparison blog post. It is deployed.
- Hero: the AI-generated family photo (720×480, blurry when stretched) is replaced by the globe and gradient described above. `hero.jpg` and the `backgroundImage` content field are removed. It is deployed.
- Blog and legal audit fixes: unverified claims removed from all posts and the blog index (the welcome post was rewritten from confirmed facts only), the surrogacy line corrected, links underlined, card titles made headings, reading width capped at about 72 characters, tag chips removed, day-month-year dates, an enquiry section and related guides at the end of every article, and a contents list on the privacy policy.
- The About image is abstract art in the hero's style, drawn by `scripts/make-covers.mjs` (usage at the top of the file). The blog uses its original cover photos (the owner's choice, 3 December 2026); the script can still draw abstract covers for them if wanted.
- Branded 404 page (`src/pages/404.astro`), served by the Worker with a 404 status. The header logo is now the mark plus a Manrope "HealthShores" wordmark, matching the footer. The Latin fonts are preloaded.
- Impeccable audit reports are saved in `.impeccable/audit/`. The latest whole-site audit scored 16/20, and every finding in it has since been fixed.
- Later on 3 December 2026, all deployed:
  - the cost-comparison cover is cropped to the three people, leaving out the made-up bar chart;
  - the hero globe has 21 routes, dashes that flow towards India, and a gentle sway on wide screens;
  - the logo symbol sits as a faint watermark behind the hero text;
  - dark mode follows the system setting.
- 22 December 2026: the hero has the tagline "Care without borders." in lime above the headline. It is `hero.tagline` in `homepage.yaml` (optional; delete the line to remove it). It is deployed.
- 22 December 2026, from a reference site the client shared (treatmentassistance.in), all deployed:
  - treatments section on the homepage, `/treatments/` overview and 17 treatment pages, in the nav and sitemap;
  - "Hospitals we work with": Apollo Hospitals, CARE Hospitals, Fortis Healthcare, Manipal Hospitals, Sparsh Hospital (owner-confirmed partners);
  - free specialist opinion stated in the contact copy, process step 2 and a new FAQ (owner-confirmed);
  - "What to include" checklist beside the enquiry form, and FAQs on sending reports and on hospitals;
  - office address links to Google Maps in the contact section and footer.
- `/impeccable audit` of the treatment pages scored 18/20 (`.impeccable/audit/2026-12-22T03-33-55Z__src-pages-treatments.md`, untracked like the other audit reports). All six findings are fixed and deployed: treatment carried into the enquiry form, short search descriptions, 65-character legal notes, current page marked in the nav, separators hidden from screen readers, breadcrumb structured data.
- 30 December 2026: the footer shows the stacked logo with tagline; the header shows "Care without borders" under the name. Deployed.
- 30 December 2026: partner hospitals hidden everywhere (homepage section, treatments-page strip, FAQ) with the `hospitals.show` switch; the content is kept. Deployed.
- All commits are pushed to `origin/main`, and the live site matches `main` (Worker version `78e5a896`).
- Homepage redesign after the `/impeccable critique` (scored 22/40; all 41 findings addressed, except the two items under "Needs input"):
  - copy rewritten for patients from Africa and the Middle East;
  - lime primary CTA plus a WhatsApp CTA;
  - Services rebuilt as grouped checklists and Process as numbered steps;
  - new FAQ section;
  - form errors and success shown as persistent states;
  - mobile contact bar;
  - skip link and scroll-spy navigation;
  - contrast fixes to meet WCAG AA;
  - eyebrow badges removed;
  - footer and logo-wordmark fixes.

## Decisions made (don't revisit unless the owner asks)

- **Audience:** patients and families from Africa and the Middle East. Positioning is "treatment in India, coordinated for you" and **free for patients**.
- **Payments** go directly to the hospital, including the booking deposit. Keep the deposit wording as it is.
- **Sender** stays `Health Shores <mail@mohankumar.dev>` for now. The backup recipient is listed in `wrangler.jsonc`.
- **GTM stays**, because Google Ads is planned. Cloudflare Web Analytics may be added alongside it.
- **Claims:** no unverified ones (patient counts, ratings, partner hospitals, accreditations) until there is real evidence. The FAQ uses confirmed facts only.
- **Testimonials and social links** stay hidden until real ones exist.
- **Blog images:** keep the original cover photos (chosen 3 December 2026 over the abstract covers). The hero and About section stay abstract. The medical-cost-comparison cover is cropped to the people only, leaving out the original's chart of made-up percentages.
- **Eastern routes:** the globe also shows Dhaka, Kathmandu, Yangon and Bangkok, kept by the owner even though the hero copy names only Africa and the Middle East. If those markets become official, update the hero subtitle to match.
- **Dark mode:** follows the system setting only, with no toggle, by the owner's choice.
- **Design rules** follow Impeccable's craft floor:
  - no eyebrow/kicker labels above headings;
  - no side-stripe borders;
  - no identical icon-card grids;
  - body text measure of 65–75ch.
- **Asking questions:** the owner prefers questions as plain text, not the interactive question widget.

## Needs input from the owner

1. **Real team and office photos** (critique finding F27). The hero and About section use abstract art; the blog keeps its original cover photos. A real photo could replace the About panel (`about.image` in `homepage.yaml`).
2. **Reply hours and timezone**, e.g. "Mon–Sat, 9am–7pm IST", to back up "reply within 24 hours" (F36).
3. **Rotate the Resend API key** if not already done. The old key was public in git history from October 2025.
4. **Rotate the Turnstile secret** if this chat log is ever shared, since the secret was pasted in it.
5. **Partner hospitals are hidden** until the owner says to show them again. Before then: **hospital logos**, from each hospital with permission to use them (SVG or transparent PNG). Put them in `src/assets/hospitals/` and set `logo` on the item in `homepage.yaml`. Also confirm the exact hospital names.
6. **Medical review of `treatments.yaml`** by a doctor or the client. It went live unreviewed at the owner's request. Check especially the transplant and fertility legal notes.
7. **Google Business Profile link**, to replace the Maps search link in `site.yaml` (`mapUrl`).
8. **Optional trust lines**, only if true: whether the team has personally visited the partner hospitals, and any press coverage (names or links).
9. **Spelling of the name**: the logo files say "Healthshores"; the site says "HealthShores" (`site.name`). Pick one.
10. **Tagline twice on the homepage**: "Care without borders" is in the header and also above the hero headline (`hero.tagline` in `homepage.yaml`). Suggested: remove the hero one.

## Next steps

1. Decide whether to commit `PRODUCT.md`, `.claude/skills/impeccable` and `.impeccable/` (excluding `config.local.json`). Never commit `.claude/settings.local.json`, `.env.local` or `.dev.vars`. `.env.local` and `.dev.vars` are in the repo's `.gitignore`; `.claude/settings.local.json` is ignored only by the global gitignore (`~/.config/git/ignore`), so add it to the repo's `.gitignore` before committing anything under `.claude/`.
2. Enable Cloudflare Web Analytics: Dashboard → Analytics & Logs → Web Analytics → add site, automatic setup.
3. Submit the sitemap in Search Console.
4. Optionally make the GitHub repo private: Settings → General → Danger Zone → Change visibility.
5. When photos and hours arrive, update `homepage.yaml` and the images in `src/assets/`, then rebuild and deploy. After deleting or renaming an image that content YAML points to, clear the stale cache with `rm -rf .astro node_modules/.astro` before `pnpm dev`.
6. Optional follow-ups: re-run `/impeccable audit` after future changes; move to a branded sender domain on Resend; add real testimonials once you have consent.
