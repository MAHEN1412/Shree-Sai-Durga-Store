# Shree Sai Durga Kirana and General Store — Online Shop

A website plus two Android apps, all running on **free plans**:

- **SSD Kirana** (customer app and website): browse, search, offers, cart, coupon, login with **mobile number + PIN**, and pay by **UPI to the shop**, **pay on delivery**, or optional Razorpay. Customers can track their orders.
- **SSD Admin** (admin app and `/admin` on the website): new orders **ring the phone even when the app is closed**. Also orders, products with photos, CSV import, stock, offers, customers (PIN reset) and shop settings.

| Part | Service | Cost |
|---|---|---|
| Website | Netlify (free plan allows business use) | ₹0 |
| Database, login, photos, live updates | Supabase free plan (Mumbai) | ₹0 |
| New-order alerts | Firebase Cloud Messaging | ₹0 |
| Building the APKs | GitHub | ₹0 |
| UPI payments | Straight to your own UPI ID | ₹0 fee |
| Card payments (optional) | Razorpay | about 2% + GST per payment |

**Tech:** Next.js 16 · React · TypeScript · Tailwind CSS · Supabase (PostgreSQL) · native Android (Java WebView) · Firebase Cloud Messaging.

---

## Setup — do these steps in order (about 1 hour)

### 1. Put the code on GitHub
1. Create a free account at [github.com](https://github.com) and install **GitHub Desktop** ([desktop.github.com](https://desktop.github.com)).
2. Unzip this project. In GitHub Desktop choose **File → Add local repository**, select the `shree-sai-durga-store` folder, accept "create a repository", then click **Publish repository** with **Keep this code private** ticked.
   (Don't drag files onto the GitHub website: it can skip the hidden `.github` folder that builds the APKs.)

### 2. Database: Supabase
1. [supabase.com](https://supabase.com) → **New project** → region **Mumbai**. Save the database password somewhere safe.
2. **SQL Editor → New query** → paste all of `supabase/schema.sql` → **Run**. This creates the tables, security rules and 10 sample products.
3. **Project Settings → API**: copy the **Project URL**, the **anon public** key and the **service_role** key (secret).
4. Recommended: **Authentication → Sign In / Providers → Email** → turn **off** "Allow new users to sign up". Accounts are then created only through the shop's own sign-up page. Login still works.

### 3. Website: Netlify
1. [netlify.com](https://www.netlify.com) → sign up with GitHub → **Add new project → Import an existing project → GitHub** → pick your repository. Netlify finds the settings by itself.
2. Before deploying, open **Environment variables** and add:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` (from step 2).
3. Click **Deploy**. You get a link like `https://ssd-kirana.netlify.app`. You can rename it under **Site configuration → Change site name**.

### 4. Make yourself the admin
1. Open your Netlify link → **Login → Create account** with the shop owner's name, mobile number and a **6-digit PIN** (use 6 digits for the admin).
2. Supabase → **SQL Editor** → run, with your number (91 in front, no + sign):
   ```sql
   update public.profiles set role = 'admin' where phone = '919876543210';
   ```
3. Refresh the website: an **Admin** button appears. Open **Admin → Settings** and fill in:
   - **Shop UPI ID**: this turns on "Pay now by UPI" for customers. A **business/merchant UPI ID** from PhonePe Business, Paytm for Business or Google Pay for Business (all free) works most reliably.
   - Shop phone, delivery fee, free-delivery amount, minimum order.
4. Replace the sample products with yours (**Products**, or **Import CSV** from a computer).

### 5. Admin alerts when the app is closed: Firebase (free, optional but recommended)
1. [console.firebase.google.com](https://console.firebase.google.com) → **Create a project** (Google Analytics not needed).
2. **Add app → Android**, package name exactly `com.ssdkirana.admin` → **Register** → **Download google-services.json**. Skip the remaining steps.
3. **Project settings → Service accounts → Generate new private key** → a `.json` file downloads. Keep it private.
4. Netlify → **Environment variables** → add three values copied from that `.json` file:
   `FIREBASE_PROJECT_ID` (project_id), `FIREBASE_CLIENT_EMAIL` (client_email), `FIREBASE_PRIVATE_KEY` (private_key, the whole value). Then **Deploys → Trigger deploy**.
5. GitHub → your repository → **Settings → Secrets and variables → Actions → Secrets → New repository secret**: name `GOOGLE_SERVICES_JSON`, value = the whole content of `google-services.json` from step 2.

Without Firebase, the admin app still rings, but only while it's open.

### 6. Build the two Android apps (APK)
1. GitHub → repository → **Settings → Secrets and variables → Actions → Variables → New repository variable**: name `SITE_URL`, value your Netlify link, e.g. `https://ssd-kirana.netlify.app` (no `/` at the end).
2. **Actions** tab → **Build Android APKs** → **Run workflow**. Wait about 5 minutes for the green tick.
3. **Releases** (right side of the repository page) → **Android apps** → download **SSD-Kirana-customer.apk** and **SSD-Admin.apk**.

Run the workflow again whenever you change `SITE_URL` or the Firebase secret. Changes to products, prices and offers show in the apps instantly, without a new APK.

### 7. Install on phones
- Send the APK by WhatsApp or Drive → tap it → allow "install unknown apps" → **Install** (tap **Install anyway** if Play Protect warns).
- **Admin phone:** open SSD Admin → log in → **Allow** notifications → tap **🔔 Turn on order alerts**. Also set **Settings → Apps → SSD Admin → Battery → Unrestricted** (Xiaomi/Vivo/Oppo: also turn on **Autostart**).
- **Test:** place an order from SSD Kirana on another phone and check that the admin phone rings.

---

## Daily use for the shop owner

| Task | Where |
|---|---|
| Handle a new order | **Orders**: Accept → Packed → Send for delivery (add the delivery person's name) → Delivered |
| Customer paid by UPI | Check your UPI/bank app for the amount (note says "Order 1001") → **UPI received** |
| Cash or UPI at the door | **Cash received** / **UPI received** |
| Cancel an order | **Cancel order** (stock goes back automatically) |
| Customer forgot PIN | **Customers** → find them → **Reset PIN** → tell them the new PIN on the phone |
| Add or edit products, photo from camera | **Products → Add product** |
| Many products at once | **Products → Import CSV** (on a computer; download the template first) |
| Goods arrived | **Stock** → type how many → **Add** |
| Coupons and banners | **Offers** |
| Close for the day | **Dashboard** → tap OPEN/CLOSED |

**About UPI payments:** money goes straight from the customer's UPI app to your bank with no fee. The app can't see your bank account, so you confirm each payment yourself with **UPI received**. If a customer didn't pay, collect at delivery.

## Optional: Razorpay (card and net-banking payments, about 2% fee)
1. Sign up at [razorpay.com](https://razorpay.com) and complete KYC.
2. Netlify → Environment variables: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` (use Test Mode first), `RAZORPAY_WEBHOOK_SECRET`.
3. Razorpay → **Settings → Webhooks → Add**: URL `https://<your-site>/api/razorpay/webhook`, the same secret, events `payment.captured` and `order.paid`. Then trigger a Netlify deploy.

## Free plan limits to know
- **Supabase** pauses a free project after about a week with almost no activity. A shop with daily orders won't hit this. If it ever pauses, open the Supabase dashboard and click **Restore**. The free plan has no automatic backups, so download one from **Database → Backups** now and then.
- **Netlify** free plan has a monthly usage allowance that is plenty for one shop. If you ever go over it, Netlify asks you to upgrade instead of charging you automatically.

## Google Play (optional, later)
Sharing APKs directly is free. For the Play Store (one-time US$25 developer fee), first create your own signing key and add the GitHub secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`. Phones then need to uninstall the old APK once.

## Security
- Prices, stock, coupons and delivery fees are calculated **inside the database**, so a customer can't change a price from the app.
- Row Level Security: customers see only their own orders; only the admin can change products, offers, settings and orders.
- PINs are stored hashed by Supabase. The admin should use a 6-digit PIN.
- Keep `SUPABASE_SERVICE_ROLE_KEY`, `FIREBASE_PRIVATE_KEY` and `RAZORPAY_KEY_SECRET` secret. Never put them in the app or share them.

## For developers
```bash
npm install
cp .env.example .env.local   # fill in values
npm run dev                  # http://localhost:3000
```
```
supabase/schema.sql      database: tables, security rules, order functions, sample data
src/app/(shop)/          customer pages        src/app/admin/   admin pages + actions.ts
src/app/api/             sign-up, orders, Razorpay
src/lib/server/push.ts   Firebase new-order alerts
android/                 Android app: main/ shared, admin/ (Firebase), customer/
.github/workflows/       builds both APKs
netlify.toml             Netlify settings
```
