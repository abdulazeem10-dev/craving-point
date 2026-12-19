# Al-Farook Restaurant Billing deployment guide

The app is split into `frontend/` and `backend/`. The Node.js API stores restaurant profiles and their menu, orders, and inventory in MongoDB.

## Set up MongoDB Atlas

1. Create a MongoDB Atlas account and a free cluster.
2. In Atlas, create a database user and allow the Render service's outbound IP addresses in Network Access.
3. Choose **Connect → Drivers → Node.js**, copy the connection string, and replace its username, password, and cluster host. Add the database name `al_farook` in the URI or set `MONGODB_DB=al_farook` in the service environment.

## Deploy the API on Render

1. Push this project to GitHub.
2. Create a Render Web Service with root directory `backend`, build command `npm install`, and start command `npm start`. Both the full repository and the backend-only repository keep the server in the `backend` folder. Or use `backend/render.yaml` as a Blueprint.
3. Set `MONGODB_URI`, `MONGODB_DB=al_farook`, `JWT_SECRET` (at least 32 characters), `PLATFORM_ADMIN_EMAIL`, `PLATFORM_ADMIN_PASSWORD`, and `FRONTEND_ORIGIN` (the exact Vercel site origin). Optional `ADMIN_EMAIL` and `ADMIN_PASSWORD` create the Al-Farook restaurant account on first startup.
4. After deployment, open `https://YOUR-API.onrender.com/health` and confirm it returns `{"ok":true,...}`.

New restaurant profiles start with the Craving Point website menu catalog and empty inventory and orders. This project uses its own `al_farook` MongoDB database; data from the original Hotel Al Gazi project is not copied. The old PostgreSQL database is not copied into MongoDB.

## Deploy the frontend on Vercel

1. Import the repository into Vercel and set the root directory to `frontend`.
2. Set `frontend/config.js` to the public Render API URL (without a trailing slash), commit, and redeploy.
3. Set the API's `FRONTEND_ORIGIN` to the final Vercel site origin and redeploy the API.
4. Sign in with the platform admin email and password from Render's environment settings to create or manage restaurant profiles. In Platform → Organizations, create each restaurant with its own business details, enabled modules, owner email, and unique username. The platform generates a temporary password after creation; share it with the Restaurant ID and username. They can sign in using the Restaurant ID, username, or email, then choose a permanent password.

## Customer order and reservation confirmations

The order and reservation forms let staff choose WhatsApp or SMS and record the guest's consent. After the record saves, the API submits a confirmation with the restaurant name, guest name, and the relevant order or reservation details. The interface confirms that the provider accepted the message; final delivery status is controlled by Twilio. If sending fails, the saved order/reservation remains intact and the dashboard reports the delivery error.

To enable delivery, add these secrets to the backend service environment (Render), never to the frontend:

- `TWILIO_ACCOUNT_SID` and `TWILIO_AUTH_TOKEN`.
- For SMS, either `TWILIO_SMS_FROM` (a Twilio SMS-enabled number) or `TWILIO_MESSAGING_SERVICE_SID`.
- For WhatsApp, `TWILIO_WHATSAPP_FROM` (a registered WhatsApp-enabled sender), `TWILIO_ORDER_WHATSAPP_CONTENT_SID`, and `TWILIO_RESERVATION_WHATSAPP_CONTENT_SID`.
- Optional `TWILIO_DEFAULT_COUNTRY_CODE` (defaults to `+91` for local 10-digit phone numbers).

Create and approve two WhatsApp content templates in Twilio. The order template must use variables `{{1}}` through `{{7}}` for guest, restaurant, order number, service type, items, total, and payment status. The reservation template uses `{{1}}` through `{{7}}` for guest, restaurant, date, time, table, guest count, and notes. Copy each template's Content SID into its matching environment variable. Twilio/WhatsApp requires explicit customer opt-in; WhatsApp proactive confirmations use approved templates. See [Twilio's Messages API](https://www.twilio.com/docs/messaging/api/message-resource) and [WhatsApp API requirements](https://www.twilio.com/docs/whatsapp/api).

## Included restaurant features

- Dashboard with today's paid sales, order count, unpaid bills, low-stock count, recent orders, and stock alerts.
- Billing for dine-in, takeaway, and delivery: add multiple dishes and portions to one bill, capture table/customer details, delivery address, order status, and payment status, then print a receipt.
- Billing controls include line-item totals, discounts, configurable GST, payment methods, printable bills, and kitchen order tickets (KOT).
- Menu management with category and Veg/Non-Veg filters, single or Half/Full prices, add/edit/search/delete, availability, cheese extras, and uploaded images (up to 1.5 MB each).
- Recipe costing can map menu portions to inventory ingredients, deduct stock when an order is placed, restore stock when the order is cancelled, and capture ingredient cost for reporting.
- Inventory tracking with quantities, reorder levels, weighted-average purchase costs, supplier purchase receiving, restocking, and low-stock alerts.
- Supplier directory and expense recording support monthly operating-cost and recipe-cost profit estimates. Profit is shown only when the month’s paid orders have complete recipes with recorded ingredient costs.
- Restaurant staff accounts have separate usernames, temporary passwords, forced first-login password changes, and server-enforced module permissions. Restaurant owners can create, edit access, deactivate, reset, and remove staff accounts.
- Live Kitchen Display: give a staff account only the Kitchen display permission for a viewer-style login. It receives new Received tickets, groups work by New / In progress / Ready, displays items and kitchen notes, refreshes every five seconds, and lets staff move tickets to Preparing or Ready. The kitchen API returns only ticket fields and does not expose bill totals or customer contact details.
- Sales reports summarize daily/monthly paid sales, bestselling items, payment methods, and estimated profit after recorded recipe costs and expenses.
- Payments and bills with unpaid totals, a manual mark-as-paid action, and printable receipts.
- Super admin portal with platform overview, restaurant account cards, activity/status summaries, and settings.
- Restaurant organization setup with business type, website/domain, contact details, owner name/email, unique username, GSTIN/default GST, and selectable Billing & POS, Orders, Dashboard & Reports, GST Invoicing, Menu, Payments, Inventory, Delivery, Dine-in & Table Service, Customer Details, Suppliers & Purchases, Expenses, and Staff permissions. Core billing, orders, reports, and GST are required; disabled modules stay hidden for restaurant owners.
- Restaurant account management: create multiple organizations, view, edit, deactivate/reactivate, permanently delete, and reset owner passwords. Each owner can sign in with the restaurant ID, username, or email and a generated temporary password, then must change it at first sign-in.
- Platform customization for application name, logo text/initials, dashboard colors, live preview, and confirmed super admin password changes.
- Platform help and AI monitoring panel; AI metrics stay unavailable until an AI provider is configured.
- Restaurant owner profiles with per-restaurant username and password credentials; password reset issues a temporary password and requires a change at next sign-in.

AI provider integration, automatic payment gateway verification, tax invoices, printer integration, additional staff roles, audit history, and multi-branch access are not included yet. Restaurant deletion permanently removes that restaurant account and its saved billing state. The payment action records the staff-entered status; it does not charge a payment method.

## Restaurant UPI payment requests

Restaurant admins can open **Payments & bills**, enter the restaurant UPI ID and payee name, and save them. In **Create order & bill**, add items and choose **Generate UPI QR** to create a QR containing that bill’s exact INR amount and reference. The QR is generated by the API; no payment gateway is configured. Scanning opens the payer’s UPI app, but the billing app does not receive a payment confirmation. Staff must verify the transaction in the merchant UPI app before marking the bill paid. Card is omitted from new billing and settlement choices for now; historical reports can still show old card records.

## Zomato and Swiggy order intake

The Orders page can currently record manually received Zomato and Swiggy orders, retain each marketplace order ID, prevent duplicate IDs per channel, and filter orders by source. This is not a live aggregator connection. Live order relay, confirmation/rejection, menu sync, and status updates require official partner/POS integration approval and credentials. Do not place partner API secrets in frontend files or customer/restaurant accounts. Configure approved credentials in the backend environment after receiving provider-specific implementation documentation.
