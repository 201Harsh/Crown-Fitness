# Crown Fitness

The Crown Fitness website and a demo management dashboard, built with Next.js 16 (App Router) and ready to deploy on Vercel.

- **Website** (`/`): the club, coaching, memberships, FAQ and a visit request form. Light and dark themes, a 3D dumbbell hero (Three.js) and scroll motion (GSAP), with reduced-motion support.
- **Dashboard** (`/dashboard`): overview, members, check-ins, payments with printable receipts, renewals, enquiries and WhatsApp renewal reminders. It is a **demo**: it runs on sample data stored in the visitor's own browser, with no login and no server database.

## Run it

Use Node.js 20.9 or newer.

```sh
npm ci
npm run dev        # http://localhost:3000
```

Before pushing, run every check at once. It runs the type check, the unit tests and the production build:

```sh
npm run check
```

## Show the demo

1. Open the website, pick a plan under **Memberships** and select **Enquire**. The visit form below preselects that plan. Submit it with the sample number `+1 202 555 0101`.
2. Select **Admin dashboard** in the header. The request is at the top of **Enquiries**. Select **Make member** to turn it into a paying member.
3. **Overview** answers "what needs doing today?": memberships ending this week, enquiries to follow up, and collections.
4. Open a member from **Members** to renew, check in, record a payment or edit their details. **Payments** prints receipts and downloads a CSV.
5. **Reminders** lists members due a WhatsApp renewal message. In the demo, sending records the message and nothing leaves the browser.
6. **Settings → Reset demo data** restores the sample gym.

## Deploy to Vercel

1. Import the GitHub repository in Vercel. The framework (Next.js), the build command and the output are detected automatically.
2. Optionally set the environment variables below, then deploy.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | The public address, for example `https://crownfitness.in`, used for social previews and the sitemap. Vercel's production domain is used when it is not set. |
| `ENQUIRY_WEBHOOK_URL` | Where visit requests are sent as JSON (a Google Apps Script, Zapier, Make or CRM webhook). Without it, visitors are handed a prefilled WhatsApp message to the front desk, so no request is lost. |
| `NEXT_PUBLIC_DEMO_DASHBOARD` | Set to `false` to stop website requests being copied into the visitor's demo dashboard. |

The site sends security headers, keeps `/dashboard` out of search engines (`robots.txt`, `noindex`) and redirects the old `/staff` address to `/dashboard`.

## Before the real launch

The dashboard shows how the system will work. A production version needs a database, staff sign-in, and a WhatsApp Business connection with approved message templates. These are planned for the real build and the mobile app.

## Project layout

```
app/                 routes: website, /dashboard screens, /api/enquiry
components/landing/  website sections and the 3D dumbbell
components/dashboard/ dashboard shell, forms and screens
lib/                 membership rules, enquiry validation, the demo workspace
tests/               unit tests (node --test)
```

## Credits

Membership dates, renewal periods, attendance limits and reminder timing are adapted from the Apache-2.0 Fitness360 (Gymkhana) project at commit `8197e4434fe152abb383ebc46c176e12aea06f10`; `lib/date-utils.ts` is vendored from it. Its licence and notice are in `licenses/`, with the font licences. [Upstream source](https://github.com/gymkhana-fitness-360/gymkhana)

The crown mark, gym floor and building images come from Crown Fitness's own artwork. The `campaign-*.webp` photographs are illustrative, generated for this site.
