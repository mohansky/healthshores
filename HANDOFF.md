# Handoff — HealthShores site

Last updated: 3 December 2026. Live at https://www.healthshores.com (apex redirects via a second custom domain; also https://healthshores.mohansky.workers.dev).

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
- Content lives in `src/content/global/site.yaml` (site info, nav, contact) and `src/content/sections/homepage.yaml` (all homepage copy, plus the hidden testimonials). The schema is in `src/content/config.ts`.
- Hero background: no photo. `src/components/Hero.astro` draws tide lines in its frontmatter, and `src/lib/heroGlobe.ts` draws an orthographic globe (centred on the Indian Ocean) with dotted routes from Lagos, Nairobi, Addis Ababa, Dar es Salaam, Riyadh, Muscat and Baghdad to Bengaluru. Both are computed at build time from `world-atlas` data with `d3-geo` and `topojson-client` (devDependencies), so the page ships plain SVG and no map JavaScript. To change the cities, destination or globe angle, edit the lists at the top of `heroGlobe.ts`. The routes show only from 1024px up; smaller screens get the waves plus a faint partial globe.
- Styling uses Tailwind 4 and Starwind; the tokens are in `src/styles/starwind.css`. Fonts are self-hosted variable Manrope (headings) and Work Sans (body).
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
- Hero: the AI-generated family photo (720×480, blurry when stretched) is replaced by the globe and tide lines described above. `hero.jpg` and the `backgroundImage` content field are removed. It is deployed.
- All commits are pushed to `origin/main`, and the live site matches `main`.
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
- **Design rules** follow Impeccable's craft floor:
  - no eyebrow/kicker labels above headings;
  - no side-stripe borders;
  - no identical icon-card grids;
  - body text measure of 65–75ch.
- **Asking questions:** the owner prefers questions as plain text, not the interactive question widget.

## Needs input from the owner

1. **Real team and office photos** to replace the remaining stock images, such as the About image (critique finding F27). The hero no longer needs a photo, but one could go back there if a good real one turns up.
2. **Reply hours and timezone**, e.g. "Mon–Sat, 9am–7pm IST", to back up "reply within 24 hours" (F36).
3. **Rotate the Resend API key** if not already done. The old key was public in git history from October 2025.
4. **Rotate the Turnstile secret** if this chat log is ever shared, since the secret was pasted in it.

## Next steps

1. Decide whether to commit `PRODUCT.md`, `.claude/skills/impeccable` and `.impeccable/` (excluding `config.local.json`). Never commit `.claude/settings.local.json`, `.env.local` or `.dev.vars`. `.env.local` and `.dev.vars` are in the repo's `.gitignore`; `.claude/settings.local.json` is ignored only by the global gitignore (`~/.config/git/ignore`), so add it to the repo's `.gitignore` before committing anything under `.claude/`.
2. Enable Cloudflare Web Analytics: Dashboard → Analytics & Logs → Web Analytics → add site, automatic setup.
3. Submit the sitemap in Search Console.
4. Optionally make the GitHub repo private: Settings → General → Danger Zone → Change visibility.
5. When photos and hours arrive, update `homepage.yaml` and the images in `src/assets/`, then rebuild and deploy. After deleting or renaming an image that content YAML points to, clear the stale cache with `rm -rf .astro node_modules/.astro` before `pnpm dev`.
6. Optional follow-ups: run `/impeccable audit` on the blog and legal pages; move to a branded sender domain on Resend; add real testimonials once you have consent.
