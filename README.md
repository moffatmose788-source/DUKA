# Duka Ledger

A multi-tenant sales & inventory ledger for informal shops (boutiques, cereal
shops, general dukas). Each shop signs up, pays a small subscription, and
gets a private drawer of products and sales — nobody can see another shop's
data. Built as plain HTML/JS + Tailwind + Firebase, so there's no build step.

## Pages

| File | Purpose |
|---|---|
| `index.html` | Router — sends the visitor to the right page based on login/subscription state |
| `auth.html` | Log in, "create shop" (owner), or "join shop" (staff, via join code) |
| `paywall.html` | Blocks access until the KSh 300 subscription is active (simulated M-Pesa STK push) |
| `dashboard.html` | Today's total sales & net profit, sales list, low-stock and debts-owed banners |
| `inventory.html` | Add products, see stock levels, "Restock needed!" / "Out of stock" badges, "Order more →" shortcut |
| `pos.html` | Tap a product, enter quantity, record cash **or credit** sales |
| `debts.html` | Book of Debts — who owes what, mark as paid, SMS reminder shortcut |
| `staff.html` | Team page — shop's join code, list of members and their role |
| `suppliers.html` | Supplier directory shortcuts, tailored to the shop's type |
| `firebase-config.js` | Firebase init + shared helpers (`requireShop`, `formatKsh`, `formatJoinCode`, etc.) used by every page |
| `firestore.rules` | Security rules — a user can only touch the shop their profile is linked to |
| `sample-data.json` | Example documents so you can see the data shape at a glance |

## New in this version

**Book of Debts (Daftari la Deni)** — `shops/{shopId}/debts`. Add a debt
manually from `debts.html`, or tick "Sell on credit" in the POS when a
trusted customer takes goods now and pays later — this both records the
sale and opens a debt entry in one step. Each entry can be marked paid, and
has a one-tap SMS reminder link (`sms:` — opens the phone's messaging app;
nothing is sent automatically).

**Supplier directory shortcuts** — `suppliers.html` is a static, curated
list keyed by shop type (Boutique → Gikomba/Toi/Eastleigh, Cereals →
Marikiti/Nyamakima, General → Kamukunji/Muthurwa). Any product marked
"Restock needed!" or "Out of stock" in `inventory.html` gets an "Order
more →" shortcut straight into this list. Edit the `DIRECTORY` object at
the top of `suppliers.html` to swap in your own trusted contacts.

**Multi-staff shops** — a shop now has more than one login. The owner
signs up as before ("Create shop" tab); staff use the new "Join shop" tab
on `auth.html` with a join code shown on `staff.html` (it's just the
shop's ID, formatted). Each member is mirrored into
`shops/{shopId}/staff/{uid}` with a `role` of `"Owner"` or `"Staff"`, so
the Team page can list everyone without needing a cross-user query.
Staff can log sales and view the dashboard; only the Owner sees the
"+ Add product" button on Inventory.

> **Security note:** the Owner/Staff distinction above (hiding "+ Add
> product") is enforced in the UI only. `firestore.rules` currently lets
> *any* member of a shop read/write everything inside it — good enough for
> a small trusted team, but if you need to actually stop staff from
> editing prices at the database level, add a `role` check to the rule for
> the `inventory` subcollection (mirroring how `staff/{uid}.role` is
> checked would work) before relying on it for anything sensitive.

## 1. Your Firebase project

`firebase-config.js` is already wired up to your **duka-ae810** project — no
placeholders to fill in. Two things still need doing in the console before
it works end to end:

1. **Authentication → Sign-in method** → enable **Email/Password**.
2. **Firestore Database → Create database** → start in **Production mode**.

## 2. Deploy the security rules

Install the Firebase CLI once (`npm install -g firebase-tools`), then from
this folder:

```bash
firebase login
firebase init firestore   # point it at your project, keep the default rules file name
# replace the generated firestore.rules with the one in this folder
firebase deploy --only firestore:rules
```

Or simplest: open **Firestore Database → Rules** in the console and paste
the contents of `firestore.rules` in directly, then click **Publish**.

## 3. Run it locally

No build tools needed — just serve the folder statically (opening the file
directly with `file://` will block Firebase's requests):

```bash
npx serve .
# or: python3 -m http.server 8000
```

Then open `http://localhost:3000` (or `:8000`) → `auth.html` to create your
first shop.

## 3b. Deploy to Firebase Hosting

Once it works locally, put it live on Firebase's own hosting (free tier
included) — this is steps 3–4 from your Firebase console's "Add a web app"
flow:

```bash
npm install -g firebase-tools     # Install Firebase CLI (console step 3)
firebase login
firebase init hosting             # pick duka-ae810, set public dir to "."
                                   # answer "N" to single-page app rewrite
firebase deploy --only hosting    # console step 4
```

Your site will be live at `https://duka-ae810.web.app`. Point staff and
shop owners at `https://duka-ae810.web.app/auth.html` to get started.


## 4. Free-tier friendly by design

- **Offline persistence** is enabled in `firebase-config.js`, so the app
  keeps working on a spotty connection and syncs once it's back.
- The dashboard only queries **today's** sales (`where("timestamp", ">=", startOfToday)`),
  not the shop's full history, to keep reads low.
- Firestore's free Spark plan gives 50,000 reads / 20,000 writes per day —
  plenty for dozens of small shops before you'd need to upgrade.

## 5. Where to plug in real M-Pesa payments

`paywall.html` currently *simulates* a successful STK push with a
`setTimeout`. For real payments:

1. Stand up a small backend (Cloud Function or any Node server) that calls
   Safaricom's **Daraja API** STK Push endpoint with the phone number and
   amount.
2. Safaricom calls your backend's **callback URL** once the customer
   confirms payment on their phone.
3. In that callback — server-side, never trusting the browser — update
   `shops/{shopId}.subscriptionStatus` to `"active"` and set
   `subscriptionExpiresAt`.
4. Have a scheduled Cloud Function flip `subscriptionStatus` back to
   `"inactive"` once `subscriptionExpiresAt` passes, so lapsed shops are
   routed back to the paywall automatically.

## 6. Natural next features

- **Book of Debts** (`daftari la deni`): a `debts` sub-collection per shop
  for credit sales, with an SMS/WhatsApp reminder trigger.
- **Supplier directory**: a static list of Gikomba/Nyamakima/Kamukunji
  contacts surfaced from the "Restock needed" badge.
- **Multi-user shops**: currently one owner per shop; add a `staff` array
  on the shop doc and extend the security rule's `shopId` check to cover
  staff UIDs too.
