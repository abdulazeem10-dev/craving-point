# Craving Point POS

Counter ordering app for Craving Point .88. Built with Expo (React Native), and runs on Android/iOS phones and tablets.

## Run it on a phone or tablet

1. Install **Expo Go** from the Play Store / App Store on the device.
2. On this PC, in this folder:
   ```
   npx expo start
   ```
3. Scan the QR code with Expo Go. The PC and the device must be on the same Wi-Fi.

To preview it in a browser instead, run `npm run web`.

## Share the UI as a website

```
npm run export:web
```

This builds the app into the `dist` folder (about 5 MB). Put that folder on any static web host to get a link, for example by dragging it onto Netlify Drop (app.netlify.com/drop). `public/_redirects` tells Netlify to send every page to the app, so reloading a screen keeps working. Each visitor gets their own empty copy: orders they try out stay in their browser.

A screen-by-screen guide for developers, with screenshots and code pointers: `docs/Al-Farooq-POS-Screen-Guide.pdf`.

## Where to change things

| What | File |
|---|---|
| Dish names, prices, sold out, new dishes | In the app: Home menu button → Menu & prices |
| Restaurant name, address, GST number, bill footer, number of tables, backup | In the app: Home menu button → Settings |
| The menu and bill details a new install starts with, sections, Dry / Gravy | `src/data/menu.ts` (readable copy: `docs/menu.md`) |
| Starting number of tables, up to 4 orders per shared table | `src/data/tables.ts` |
| Colours, fonts, spacing | `src/theme.ts` |
| Saved orders, order numbers, active / closed / cancelled / paid, order types (Dine In, Takeaway, Delivery) | `src/store/orderStore.ts` (kept on the device) |

### Screens (`src/app/`)

| Flow | Screens |
|---|---|
| Takeaway / Delivery | `index` Home → NEW ORDER → `menu` → `item/[id]` pop-up → `cart` → `bill/[no]` |
| Delivery customer | `customer` (phone, name, address; asked at checkout, or from the menu's Customer button; `?order=N` corrects a placed order) |
| Dine In / Take Away / Delivery tabs | `orders` (table map, or active takeaway / delivery orders with P/NP and the swipe-to-complete cart) |
| A table | free table → `menu?table=N`; one order → `dine/[no]`; shared table → `table/[no]` (Order 1–4) |
| Order details, closed orders | `order/[no]` pop-up (Print, Resume, Cancel order), `closed` (cancelled orders are listed but not counted in the total) |
| Home menu button (top right) | `manage/reports` (sales, CSV export), `manage/cashflow` (money in, out, expenses), `manage/menu` and `manage/dish`, `manage/customers`, `manage/settings` |

Gestures use `react-native-gesture-handler` and `react-native-reanimated`, both included in Expo Go.

To use a real food photo, put it in `assets/food/` and add `image: require('../../assets/food/fried-rice.jpg')` to that item in `menu.ts`.

## Where data is kept

Orders, cash entries, menu changes and settings are saved on the device and synchronized with the restaurant API. Owner Backup settings support daily Google Drive and Gmail copies, restoring the latest Drive backup, and importing a downloaded JSON attachment.

## Deploy

- **Website:** import the repository in Vercel. `vercel.json` has the build settings.
- **Android app:** Build and release Android APK runs on every push to `main` and can also be started manually. GitHub Actions generates the Android project, builds with Gradle, verifies the signature, and publishes the APK to GitHub Releases with a download link. Expo cloud builds and `EXPO_TOKEN` are no longer needed.

  Before the first release, configure signing in the frontend repository under **Settings → Secrets and variables → Actions**. To preserve updates for existing installations of `com.alfarooq.counter`, download the **same** keystore used by the existing Expo APK. In the frontend directory run `npx eas-cli@28.5.0 credentials`, select Android and the APK profile, then select **Credentials.json: Upload/Download credentials between EAS servers and your local json** → **Download credentials from EAS to credentials.json**. Keep the downloaded files private and outside version control.

  Add Actions secrets `ANDROID_KEYSTORE_BASE64` (base64 of the keystore file), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` using the values in the downloaded `credentials.json`. On PowerShell, copy the encoded file to your clipboard with `[Convert]::ToBase64String([IO.File]::ReadAllBytes('C:\path\to\keystore.jks')) | Set-Clipboard`. Paste it directly into the secret field. Never commit or share the keystore or passwords.

  Optionally set repository variable `ANDROID_SIGNING_CERT_SHA256` to the expected certificate fingerprint to reject an unexpected signing key. `ANDROID_VERSION_CODE_BASE` defaults to `18`; set it to at least the highest version code already distributed. Each workflow run adds its run number to this base. Keep the base stable once GitHub releases begin.

## Checks

```
npx tsc --noEmit
npx expo lint
```
