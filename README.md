# AIVI MarketOS

A founder demo for setting up independent pharmacy websites during store visits. Two salesperson accounts have separate store lists. Owners manage their store, and a support desk checks deployed websites. There is no super-admin login.

[Sales dashboard](docs/sales.jpg) · [All 12 templates](docs/templates.jpg) · [Customer storefront](docs/storefront.jpg)

![Sales 1 workspace in AIVI MarketOS](docs/sales.jpg)

## Try the demo

1. Sign in as **Sales 1**, select **Create store**, then start from scratch or choose **Fill with sample data**. Sales 2 has a different portfolio.
2. Enter the store story, contact details and address. Add up to five shop photos, an optional owner portrait, pharmacist information and sample compliance attachments. Select a cover photo. Use only fictional data and files.
3. Use **Catalog** to add items, import an [Excel template](public/marketos-catalog.xlsx) or [CSV template](public/marketos-catalog.csv), or add sample essentials. The first sheet needs Name, Stock and Price or MRP. Use one row per SKU. Include brand, generic, manufacturer, strength and pack to distinguish variants. Import appends items and rejects duplicate SKUs. Choose **Adjust stock** to receive or subtract units from an existing SKU.
4. Preview any of the **12 templates**, review the checklist and click **Deploy website**. The app writes a store record and opens a permanent path under the current deployment, such as `/s/greencross`. The client gets a new website immediately using the same Next.js application. No separate Vercel project, DNS change or Shopify account is involved.
5. Open the standalone link or view the website inside MarketOS. On the storefront, add a sample essential such as hand wash, select **Home delivery** or **Store pickup**, select Rahul and simulate UPI payment. Keep the storefront tab open to watch the progress bar.
6. In the workspace, open the bell or **Orders**. Start packing and choose the next step until collection or delivery. Try stock adjustments in **Inventory** and check the storefront again. Status and inventory refresh approximately every five seconds while the views are open.
7. Use **Owner handoff** to open the owner dashboard in browser mode, or enable a store-specific code in shared mode. Owners can add products, edit, remove or restock SKUs, manage orders and see their own store details and documents.
8. Open the profile menu and switch roles or sign out. **Support** checks published pages, catalog availability and review dates while the screen is open. The team can log a problem, correct the store, recheck it and resolve the issue. A sample issue is included. Checks run manually and every 90 seconds. This is a support screen, with no external alerts or background monitoring.

## Vercel setup

Import this repository into Vercel, choose **Next.js** and keep the repository root as the project root. Use Node 22.13 or later. The build command is `npm run build`.

**Browser demo** runs with no environment variables. Sample roles are a role picker. IndexedDB holds the stores, sample files and orders in this browser on this origin. The built-in sample sites work on every device. A new store or edit is local to the browser that made it. Adding a database later starts a separate shared dataset.

**Shared demo** is required for a salesperson to publish a new storefront that other devices can open. Connect a dedicated Postgres database through the [Vercel Marketplace](https://vercel.com/docs/postgres) or use an existing test database. Set the following server-side environment variables in Vercel before deploying, or redeploy after changing them.

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Pooled PostgreSQL connection string with TLS. `POSTGRES_URL` is also accepted. |
| `MARKETOS_SALES_1_PASSWORD` | Unique random code for the first salesperson, at least 16 characters. |
| `MARKETOS_SALES_2_PASSWORD` | Unique random code for the second salesperson, at least 16 characters. Leave unset to disable this login. |
| `MARKETOS_SUPPORT_PASSWORD` | Separate random code for support, at least 16 characters. |

Keep credentials in the hosting environment. Never use a public client prefix or commit a real environment file. Use a fresh database with permission to create the two demo tables, `marketos_demo` and `marketos_files`. They initialize on first use. Seed data includes fictional stores and mock orders.

The shared sign-in form identifies the role by its code. Use different browser profiles to demonstrate different signed-in roles simultaneously. In **Owner handoff**, enable access, reveal the code and share it privately with that store owner. Sessions last 12 hours. Rotating the database connection string or support secret invalidates existing sessions and owner codes. A new handoff code can be revealed in store details.

Share the **production storefront URL** or print the counter QR, never the access code. Anyone able to reach the deployment can visit a published storefront without signing in to MarketOS. Vercel deployment protection, if enabled, may independently restrict visitors. For a quick test, visit `/s/greencross` and `/s/medplus`. A published store keeps its URL when renamed. Its QR leads to the store website and does not request payment.

## Scope and privacy

- This is a prototype. Use sample documents only. The app has no real payment, prescription, courier, reimbursement, billing or subscription integrations.
- The storefront shows the story, shop photos, public phone and hours, premises, licence holder, licence number, pharmacist details and catalog. It does not return private attachments, owner portrait, owner email, GSTIN or other customers’ orders. Hospital mode includes a purchase-price disclosure. Retail purchase costs stay out of the public catalog.
- New and imported items are display-only. Simulated checkout accepts the provided everyday essentials only. Sample orders reserve stock immediately. The app does not offer medicine sales or dispensing.
- The UP checklist is an aid for reviewing a demo. Reporting on the directive describes a website, counter access, licence and pharmacist details and weekly stock information. See [Pharmabiz](https://www.pharmabiz.com/PrintArticle.aspx?aid=191210&sid=1) and [Hindustan](https://www.livehindustan.com/uttar-pradesh/up-retail-medical-store-pharmacy-to-start-websites-with-stock-price-and-other-details-201791442541128.html). Confirm the signed direction and current requirements with [UP FSDA](https://niveshmitra.up.gov.in/contact-us/nodal-officers-dept) before real use. The demo provides no legal certification.
- Demo limits include 4 MB per photo or PDF, 3 MB per catalog import, 2,000 products per store, 60 stores and a 2 MB workspace write limit. The database stores file bytes separately. Detaching a file removes its reference but retains the underlying file. Use a disposable database and remove it after testing if the data is no longer needed.
- The shared demo uses revision checks to prevent overwriting simultaneous changes. Refresh when another session updates the same workspace. Live customer data, individual credential revocation, audit logging, hardened access controls, backup policies, production monitoring and operational security review are outside this demo.

## Local development

```sh
npm ci
npm run dev
```

Open [localhost](http://localhost:3000). To use shared mode locally, add the server settings to an ignored `.env.local` file and restart.

```sh
npm run typecheck
npm test
npm run build
npm start
```

Tests use a disposable in-process Postgres engine and an IndexedDB test adapter. No live database or real payments are required. Inter fonts are distributed with their [licence](public/inter-license.txt).
