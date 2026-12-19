# User roles and sign-in

The website and the Android app use the same sign-in: `POST /api/auth/login` on the backend (`backend/server-v2.js`).
There are three kinds of account.

| Role | Who | How the account is created | Signs in with |
|---|---|---|---|
| `platform_admin` | Super admin (you) | One account, set on the server with the `PLATFORM_ADMIN_EMAIL` setting | That email + its password |
| `restaurant_admin` | Restaurant owner | Platform admin → Organizations → Add restaurant | Restaurant ID, username, or email + password |
| `restaurant_staff` | Restaurant staff | Restaurant owner → Staff | Username or email + password |

## What happens at sign-in

1. The login screen sends the login ID and password.
2. The server checks them in this order: platform admin, then restaurant owner, then staff.
3. It answers with a sign-in token and the role. The token also contains the role, and is valid for 12 hours.
4. The app or website opens the screens for that role:
   - **Platform admin** → platform dashboard.
   - **Restaurant owner / staff** → POS home. Staff only see the pages their permissions allow.
5. A restaurant owner or staff member using a temporary password must choose a new one first.

Accounts are refused when the restaurant is deactivated, or when the staff account is switched off.
A restaurant whose trial or subscription has ended can sign in, but sees the lock screen.

## Platform admin in the Android app

The platform admin can use the app with the same email and password as on the website.
The app has the same platform pages as the website:

| Page | What it does |
|---|---|
| Dashboard | Restaurant counts, how many are active, owner setups pending, recent restaurants |
| Organizations | Every restaurant with its details, plan, data size and backup status. Actions: Plan / trial, Edit, Reset password, Activate / Deactivate, Delete. **＋ Add restaurant** creates a new one. |
| Plan / trial | Give a subscription, lifetime plan, activation code, extend the free trial, or block |
| AI Assistant | Same information page as the website |
| Settings | Owner accounts (reset password), application name, trial-end contact, logo, colors, and changing the super admin password |

Differences from the website:
- Where the website has **Copy**, the app has **Share**, which opens WhatsApp, SMS, email, and so on.
- After changing the super admin password, the app signs out. Sign in again with the new password.

"Keep me signed in on this device" works the same for every role.

## Where the code is

- Server sign-in and role checks: `backend/server-v2.js` (`/api/auth/login`, `requireRole`, `/api/platform/*`)
- Website: `frontend/app-v2.js` (`platformPage`, `platformSettingsPage`)
- App sign-in: `mobile/src/app/login.tsx`
- App platform pages: `mobile/src/app/platform/`; shared code in `mobile/src/platform/`
- Reading the role from the token: `isPlatformToken()` in `mobile/src/services/api.ts`
