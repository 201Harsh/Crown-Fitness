# Crown Fitness

Crown Fitness includes the Anand gym website and a staff portal for memberships, renewals, attendance, payments, website enquiries and WhatsApp reminders.

## Show the demo

Use Node.js 24 or newer and run `npm ci`, `npm run build`, then `npm start`. The build bundles the landing page’s scroll motion and the optional Three.js scene. Open [the gym website](http://localhost:3000) and select **Admin dashboard** in the header, or go straight to [the admin dashboard](http://localhost:3000/staff). The demo creates a workspace with sample records for each browser: about 130 members with a year of payments, a team of seven, classes, challenges and supplement stock.

The dashboard follows the module layout of the Gymkhana (Fitness360) admin: Dashboard and Analytics; Members, Leads, Payments, Bills & receipts, Supplements (GST), Salaries & expenses, Renewals, Overdue tracking, WhatsApp reminders, Campaigns, WA history and Classes; Attendance, Workouts and Challenges; Tasks, Employees and Trainers; and Settings with the action log. Use the **Super admin / Front desk** switch in the top bar to show the restricted front-desk view, and press **Ctrl K** to search members, leads and pages.

1. Select a membership on the website and submit an enquiry using the sample number `+1 202 555 0101`. Open **Leads** in the dashboard to see it in the pipeline, move it through the stages and convert it to a member.
2. Open **Members** to add a member and select a payment method to log the first payment. Select a member’s name to open their profile. **Attendance** lets you check the member in. **Payments** includes a CSV export, and **Bills & receipts** prints a receipt.
3. Open **WhatsApp reminders**, preview a queued message and select **Run reminder check**. **WA history** records simulated messages. Running the check again skips reminders already logged for the same member, expiry date and stage.
4. Open **Renewals** or **Overdue tracking** and renew a lapsed membership. The new expiry appears in the member’s record, and the previous expiry leaves the reminder queue.
5. Use **Reset demo** under **Settings** to restore the sample records in your current browser.

Demo workspaces use SQLite and expire after a week of inactivity. Payment forms record amounts received by staff. The website enquiry form sends a request to the portal for staff follow-up.

## Deploy the demo

Use a Node.js 24+ web service or build the included Docker image. Choose a persistent volume for the SQLite database and run a single service instance.

```sh
docker build -t crown-fitness .
docker run --rm -p 127.0.0.1:3000:3000 -v crown-fitness-data:/data crown-fitness
```

For a hosted Node service, use `npm ci && npm run build` as the build command and `npm start` to run the application. Set `HOST=0.0.0.0`, the provider’s `PORT`, and `CROWN_DB_PATH` on the persistent volume. Set `CROWN_PUBLIC_ORIGIN` to the HTTPS URL with no trailing slash. The load balancer health endpoint is `GET /health`.

## Connect a real club

Copy `.env.example` to `.env` for local configuration and run `node --env-file=.env server.mjs`. On a host, set values in its environment settings. Set `CROWN_MODE=live`, configure an HTTPS public origin and a dedicated staff username and password of at least 16 characters. Live mode starts with an empty workspace and requires staff credentials at `/staff`. Use the HTTPS proxy for all browser traffic.

For scheduled reminders, configure the Meta phone number ID, access token, Graph API version and approved templates. Both templates must use two positional body variables in this order. `{{1}}` is the member’s first name and `{{2}}` is the membership end date. Configure one template for an upcoming expiry and one for an expired membership. Record each member’s WhatsApp opt-in and enable reminders in the staff portal. An always-on process checks the queue every five minutes. The history shows Meta acceptance when Meta returns a message ID. An uncertain result requires staff review before any manual follow-up. [Meta WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/)

The staff portal uses one front-desk account. Set up host backups for the persistent volume and validate the live WhatsApp integration with a test recipient before enrolling members. Live card and UPI checkout, per-staff permissions and delivery receipt webhooks are outside this release.

## Source credits

The date utilities, membership period, attendance policy, renewal draft and Meta transport derive from the Apache-2.0 repository supplied for this project, at commit `8197e4434fe152abb383ebc46c176e12aea06f10`. The date utilities are vendored in `src/date-utils.ts`. The adapted logic lives in `src/rules.mjs` and `src/whatsapp.mjs`. The app includes the copyright notice, license and font licenses under `licenses/`. The crown mark, gym floor image, and building image come from the supplied Crown Fitness artwork. The `public/assets/campaign-*.webp` assets are illustrative campaign photographs generated with the built-in ImageGen. [Upstream source](https://github.com/gymkhana-fitness-360/gymkhana)

The photography brief paired dark charcoal and warm bronze lighting across two productions. A wide hero portrait shows a South Asian athlete holding a dumbbell on the right side of a shadowed gym. A four-image campaign spread depicts a deadlift, treadmill training, a rooftop workout area at sunset, and a timber sauna.
