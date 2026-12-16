# Cloudflare Pages & Functions — Complete Build, Auto-D1/R2 & Deployment Guide (A–Z)

এই গাইডটি আপনি প্রজেক্টে সংরক্ষণ (`CLOUDFLARE-DEPLOY.md`) বা ডাউনলোড করে রাখতে পারবেন। এখানে এই রিপোজিটরির **৩টি আলাদা প্রজেক্ট (`Public Website + API Functions`, `Admin Control Center V2`, এবং `Page Manager`)** আলাদাভাবে (separate) Cloudflare Pages-এ বিল্ড ও ডেপ্লয় করার A–Z সব স্টেপ এবং কমান্ড দেওয়া আছে।

---

## সূচিপত্র (Table of Contents)
1. [প্রজেক্টের ৩টি আলাদা Cloudflare Pages টার্গেট (Overview)](#1-প্রজেক্টের-৩টি-আলাদা-cloudflare-pages-টার্গেট-overview)
2. [প্রজেক্ট ১: Public Website + Edge Functions (`messenger-clone`) — Auto D1 & R2 সহ](#2-প্রজেক্ট-১-public-website--edge-functions-messenger-clone--auto-d1--r2-সহ)
3. [প্রজেক্ট ২: Standalone Admin Control Center V2 (`admin/`)](#3-প্রজেক্ট-২-standalone-admin-control-center-v2-admin)
4. [প্রজেক্ট ৩: Standalone Page Manager (`manage/`)](#4-প্রজেক্ট-৩-standalone-page-manager-manage)
5. [টার্মিনাল / CLI কমান্ড চিটশিট (Wrangler CLI দিয়ে বিল্ড ও ডেপ্লয়)](#5-টার্মিনাল--cli-কমান্ড-চিটশিট-wrangler-cli-দিয়ে-বিল্ড-ও-ডেপ্লয়)
6. [ডিপ্লয়মেন্টের পর লাইভ ভেরিফিকেশন চেকলিস্ট](#6-ডিপ্লয়মেন্টের-পর-লাইভ-ভেরিফিকেশন-চেকলিস্ট)

---

## 1. প্রজেক্টের ৩টি আলাদা Cloudflare Pages টার্গেট (Overview)

একই Git রিপোজিটরি থেকে আপনি Cloudflare Pages-এ **৩টি সম্পূর্ণ আলাদা প্রজেক্ট** তৈরি ও বিল্ড করতে পারবেন:

| ক্রম | প্রজেক্টের ধরন | Cloudflare প্রজেক্ট নাম (উদাহরণ) | Root Directory | Build Command | Build Output Directory |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **১** | **Public Website + `/api/*` Functions** | `messenger-clone` | `/` *(ফাঁকা বা রুট)* | `npm run build` | `dist` |
| **২** | **Admin Control Center V2** | `messenger-clone-admin` | `admin` | `npm run build` | `dist` |
| **৩** | **Page Package Manager** | `page-manager` | `manage` | `npm run build` *(বা ফাঁকা)* | `.` |

---

## 2. প্রজেক্ট ১: Public Website + Edge Functions (`messenger-clone`) — Auto D1 & R2 সহ

### ধাপ ২.১ — Cloudflare API Token তৈরি (Auto D1 & R2 তৈরি করার জন্য)
আপনি যদি চান প্রথমবার বিল্ড হওয়ার সময় প্রজেক্ট নিজে থেকেই **Cloudflare D1 Database (`messenger-db`)** এবং **Cloudflare R2 Storage (`messenger-clone-r2`)** তৈরি করে নিক এবং পরবর্তী রিবিল্ডগুলোতে সেটিই বারবার রিইউজ করুক:
1. Cloudflare ড্যাশবোর্ডে যান: **My Profile → API Tokens → Create Token → Create Custom Token**।
2. নিচের ৩টি পারমিশন দিন:
   - `Account` → `D1` → **`Edit`**
   - `Account` → `Workers R2 Storage` → **`Edit`**
   - `Account` → `Cloudflare Pages` → **`Edit`**
3. টোকেনটি কপি করে রাখুন (`CLOUDFLARE_API_TOKEN`) এবং আপনার Cloudflare ড্যাশবোর্ডের ডান পাশের সাইডবার থেকে **Account ID** (`CLOUDFLARE_ACCOUNT_ID`) কপি করুন।

### ধাপ ২.২ — Cloudflare Pages-এ প্রজেক্ট কানেক্ট ও Build সেটিংস
1. Cloudflare Dashboard → **Workers & Pages → Create application → Pages → Connect to Git**।
2. আপনার রিপোজিটরি সিলেক্ট করে নিচের **Build settings** দিন:
   - **Project name:** `messenger-clone`
   - **Production branch:** `main` (অথবা আপনার ব্রাঞ্চ)
   - **Framework preset:** `None` (বা `Vite`)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Root directory:** `/` *(ফাঁকা রাখুন)*

### ধাপ ২.৩ — Environment Variables সেট করা (Settings → Environment variables)
**Production** এবং **Preview** উভয় এনভায়রনমেন্টের জন্য নিচের ভ্যারিয়েবলগুলো যোগ করুন:

```ini
# ১) প্রথম বিল্ডে Auto D1 + R2 তৈরি এবং পরের রিবিল্ডগুলোতে অটো-রিইউজ করার জন্য:
CLOUDFLARE_API_TOKEN=আপনার_ক্লাউডফ্লেয়ার_এপিআই_টোকেন
CLOUDFLARE_ACCOUNT_ID=আপনার_ক্লাউডফ্লেয়ার_অ্যাকাউন্ট_আইডি

# ২) ঐচ্ছিক কাস্টম নাম ও বিল্ড গার্ড (না দিলে ডিফল্ট মান ব্যবহৃত হবে):
CF_PAGES_PROJECT_NAME=messenger-clone
CF_D1_DATABASE_NAME=messenger-db
CF_R2_BUCKET_NAME=messenger-clone-r2
CF_AUTO_PROVISION_STRICT=false

# ৩) Admin API সিকিউরিটি টোকেন (/api/admin/* প্রোটেক্ট করার জন্য বাধ্যতামূলক):
API_AUTH_TOKEN=যেকোনো_একটি_শক্তিশালী_গোপন_টোকেন_দিন

# ৪) আপনার আলাদা Admin প্যানেলের ডোমেইন থেকে API কল করার অনুমতি (CORS):
CORS_ALLOWED_ORIGIN=https://messenger-clone-admin.pages.dev

# ৫) আলাদা Admin প্যানেলের ভেতর Live Split Preview iframe চালানোর অনুমতি:
ADMIN_FRAME_ANCESTORS=https://messenger-clone-admin.pages.dev,https://page-manager.pages.dev
```

> **অটো-প্রভিশনিং এবং Setup-Wizard ENV প্রোটেকশন কীভাবে কাজ করে (`scripts/cf-auto-provision.ts` + `wrangler.template.toml`):**
> - **Setup-Wizard ENV ১০০% সুরক্ষিত:** রিপোজিটরির রুটে স্থায়ী `wrangler.toml` ট্র্যাক না করে `wrangler.template.toml` রাখা হয়েছে (এবং `/wrangler.toml` gitignored)। ফলে আপনি Cloudflare Pages-এ প্রজেক্ট তৈরির সময় (Connect to Git স্ক্রিনে) যে Environment Variables সেট করবেন, বিল্ডের শুরুতে Cloudflare সেটি আর কখনোই মুছে ফেলবে না (`Build environment variables: (none found)` সমস্যাটি আর কখনোই হবে না)।
> - **প্রজেক্টের নাম অটো-ডিটেক্ট (`CF_PAGES_URL`):** আপনি প্রজেক্টের নাম `public-bsd` বা অন্য যাই দিন না কেন, বিল্ডের সময় `CF_PAGES_URL` থেকে স্ক্রিপ্টটি স্বয়ংক্রিয়ভাবে প্রজেক্টের নাম শনাক্ত করে নেয়।
> - **১ম বিল্ডে (First Build):** `npm run build` চলার সময় `prebuild` হুক স্বয়ংক্রিয়ভাবে `npm run pages:sync && npm run cf:provision` চালায়। এটি Cloudflare API দিয়ে `messenger-db` (D1) ও `messenger-clone-r2` (R2) তৈরি করে, `migrations/0001_initial.sql`-এর ৭টি টেবিল রান করে, সক্রিয় ব্রাঞ্চ (`CF_PAGES_BRANCH` -> `production` বা `preview`) অনুযায়ী Pages প্রজেক্টে `DB` ও `APP_R2` বাইন্ডিং যুক্ত করে, `CLOUDFLARE_API_TOKEN` ও `API_AUTH_TOKEN`-কে এনক্রিপ্টেড **Secret (`secret_text`)** হিসেবে সেভ করে এবং বিল্ডের ভেতরে ডাইনামিক `wrangler.toml` জেনারেট করে ডিপ্লয় সম্পন্ন করে।
> - **২য় ও পরবর্তী সকল রিবিল্ডে (Rebuilds):** আগে থেকেই ড্যাশবোর্ডে সেভ থাকা ভ্যারিয়েবল, অপর এনভায়রনমেন্টের `secret_text`, ও D1/R2 স্বয়ংক্রিয়ভাবে রিইউজ ও সুরক্ষিত থাকে — নতুন কোনো ডাটাবেজ বা বাকেট তৈরি করে না। প্রোভিশনিং API এররে বিল্ড থামাতে চাইলে `CF_AUTO_PROVISION_STRICT=true` সেট করুন।

---

## 3. প্রজেক্ট ২: Standalone Admin Control Center V2 (`admin/`)

Admin প্যানেলটি (`admin/`) পাবলিক সাইট থেকে সম্পূর্ণ আলাদা Cloudflare Pages প্রজেক্ট হিসেবে বিল্ড ও হোস্ট করা যাবে।

### ধাপ ৩.১ — Cloudflare Pages Build সেটিংস
1. Cloudflare Dashboard → **Workers & Pages → Create application → Pages → Connect to Git**।
2. একই রিপোজিটরি সিলেক্ট করে নিচের সেটিংস দিন:
   - **Project name:** `messenger-clone-admin`
   - **Root directory:** `admin` *(অবশ্যই `admin` লিখবেন)*
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`

### ধাপ ৩.২ — Environment Variables (ঐচ্ছিক)
```ini
# লগইন স্ক্রিনে Public Website-এর API URL অটো-ফিল রাখার জন্য (কোনো সিক্রেট টোকেন এখানে দেবেন না):
VITE_API_BASE_URL=https://messenger-clone.pages.dev
```
*(নোট: `API_AUTH_TOKEN` কখনোই `VITE_*` ভ্যারিয়েবলে রাখবেন না। অ্যাডমিন প্যানেলে ঢোকার সময় ব্রাউজারের Auth Gate-এ টোকেনটি দেবেন।)*

---

## 4. প্রজেক্ট ৩: Standalone Page Manager (`manage/`)

Page Manager (`manage/`) একটি স্ট্যাটিক ইন-ব্রাউজার টুল, যা দিয়ে ব্রাউজারেই প্রজেক্ট `.zip` ইম্পোর্ট, নতুন পেজ ইনস্টল/রিমুভ, `page.manifest.json` এডিট এবং ক্লিন `.zip` এক্সপোর্ট করা যায়।

### ধাপ ৪.১ — Cloudflare Pages Build সেটিংস
1. Cloudflare Dashboard → **Workers & Pages → Create application → Pages → Connect to Git**।
2. একই রিপোজিটরি সিলেক্ট করে নিচের সেটিংস দিন:
   - **Project name:** `page-manager`
   - **Framework preset:** `None`
   - **Root directory:** `manage` *(অবশ্যই `manage` লিখবেন)*
   - **Build command:** `npm run build` *(অথবা ফাঁকা রাখুন)*
   - **Build output directory:** `.` *(একটি ডট `.` দিন)*
3. এতে কোনো Environment Variable প্রয়োজন নেই।

---

## 5. টার্মিনাল / CLI কমান্ড চিটশিট (Wrangler CLI দিয়ে বিল্ড ও ডেপ্লয়)

আপনি চাইলে আপনার পিসির টার্মিনাল থেকেও যেকোনো সময় ৩টি প্রজেক্ট আলাদাভাবে বা একসাথে বিল্ড ও ডেপ্লয় করতে পারবেন:

### ক. লোকাল ইনস্টলেশন ও ফুল ভেরিফিকেশন
```bash
# ১. রুট ও অ্যাডমিন ডিপেন্ডেন্সি ইনস্টল
npm install
cd admin && npm install && cd ..

# ২. পেজ রেজিস্ট্রি সিঙ্ক, টাইপস্ক্রিপ্ট লিন্ট ও ১৪৮টি অটোমেটেড টেস্ট রান
npm run pages:sync
npm run lint
npm test
```

### খ. লোকাল Cloudflare Pages বিল্ড চেক (৩টি আলাদাভাবে অথবা একসাথে)
```bash
# শুধু Public Website + Edge Functions বিল্ড চেক (dist/ + .wrangler/functions-dist/)
npm run cf:build

# শুধু Admin Control Center V2 বিল্ড চেক (admin/dist/)
npm run cf:build:admin

# শুধু Page Manager বিল্ড চেক (manage/)
npm run cf:build:manage

# ৩টি প্রজেক্ট একসাথে বিল্ড চেক
npm run cf:build:all
```

### গ. লোকাল Cloudflare Wrangler ইমুলেটরে প্রিভিউ
```bash
# Public Website + Functions লোকাল প্রিভিউ (http://127.0.0.1:8788)
npm run cf:dev

# লোকাল D1 SQLite ডাটাবেজ ইনিশিয়ালাইজ করতে চাইলে:
npm run cf:d1:init

# Admin Control Center V2 লোকাল প্রিভিউ (http://127.0.0.1:3001)
npm run cf:dev:admin

# Page Manager লোকাল প্রিভিউ (http://127.0.0.1:3002)
npm run cf:dev:manage
```

### ঘ. Wrangler CLI দিয়ে সরাসরি Cloudflare-এ লাইভ ডেপ্লয়
```bash
# ১. শুধু Public Website + Functions ডেপ্লয়:
npm run cf:deploy

# ২. শুধু Admin Control Center V2 ডেপ্লয়:
npm run cf:deploy:admin

# ৩. শুধু Page Manager ডেপ্লয়:
npm run cf:deploy:manage
```

---

## 6. ডিপ্লয়মেন্টের পর লাইভ ভেরিফিকেশন চেকলিস্ট

১. **Public API ও Database মোড চেক করুন:**
   ```bash
   curl -sS https://messenger-clone.pages.dev/api/health
   ```
   এবং অ্যাডমিন হেলথ চেক করতে:
   ```bash
   curl -sS -H "Authorization: Bearer <আপনার_API_AUTH_TOKEN>" \
     https://messenger-clone.pages.dev/api/admin/health
   ```
   - এখানে `"runtime": "cloudflare-pages-functions"`, `"storageMode": "cloudflare-d1+r2"` (অথবা `"cloudflare-d1"`), এবং `"storageHealthy": true` দেখাবে।

২. **Admin Control Center V2 (`https://messenger-clone-admin.pages.dev`) চেক করুন:**
   - ব্রাউজারে ওপেন করে **API Base URL**-এ `https://messenger-clone.pages.dev` এবং **API Auth Token**-এ আপনার `API_AUTH_TOKEN` দিয়ে **Connect** করুন।
   - বাম পাশের সাইডবারে **`PAGES`** সেকশনে **`ChatsPage`**, **`InstagramEntryPage`**, **`SupportPage`**, এবং **`windowsLight`** দেখতে পাবেন।
   - যেকোনো কনফিগ পরিবর্তন করে **Save Changes** দিলে সেটি সরাসরি Cloudflare D1 + R2-তে সেভ হবে এবং পাবলিক সাইটে সাথে সাথে লাইভ আপডেট হয়ে যাবে।
