# 🚀 Production Deployment Guide

Complete guide for deploying Muminbook to production using free tier services.

## 📋 Table of Contents

- [Architecture Overview](#architecture-overview)
- [Prerequisites](#prerequisites)
- [Step 1: MongoDB Atlas](#step-1-mongodb-atlas-database)
- [Step 2: Render](#step-2-render-backend-api)
- [Step 3: Cloudflare Pages](#-step-3-cloudflare-pages-frontend)
- [Environment Variables](#environment-variables)
- [Post-Deployment](#post-deployment)
- [Troubleshooting](#troubleshooting)

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                   PRODUCTION STACK                   │
├─────────────────────────────────────────────────────┤
│                                                      │
│  ┌──────────────┐    ┌──────────────┐              │
│  │  Cloudflare  │───▶│    Render    │              │
│  │  (Frontend)  │    │  (Backend)   │              │
│  │              │    │              │              │
│  │  React App   │    │  Express API │              │
│  └──────────────┘    └──────┬───────┘              │
│                              │                       │
│                              ▼                       │
│                      ┌──────────────┐              │
│                      │ MongoDB Atlas│              │
│                      │  (Database)  │              │
│                      └──────────────┘              │
│                                                      │
└─────────────────────────────────────────────────────┘
```

**Services:**

- **MongoDB Atlas**: Free 512MB database (M0 cluster)
- **Render**: Free backend hosting (spins down after 15min inactivity)
- **Cloudflare Pages**: Static frontend hosting with GitHub integration

**Cost:** $0/month (100% free forever)

---

## ✅ Prerequisites

Before deploying, ensure you have:

- [x] GitHub account (for deployments)
- [x] Code pushed to GitHub repository
- [x] All services working locally with Docker
- [x] Email addresses for each service signup

**Estimated Time:** 30-45 minutes

---

## 📦 Step 1: MongoDB Atlas (Database)

### ✅ You Already Have Cluster0!

**Good news:** You can reuse your existing MongoDB Atlas cluster - no need to create a new one!

### 1.1 Configure Network Access (If Not Done Already)

1. Go to **"Network Access"** (left sidebar)
2. Click **"Add IP Address"**
3. Click **"Allow Access from Anywhere"** (0.0.0.0/0)
   - ⚠️ This is safe because we use username/password authentication
4. Click **"Confirm"**

### 1.2 Create Database User (If Not Exists)

1. Go to **"Database Access"** (left sidebar)
2. Click **"Add New Database User"**
3. Authentication: **Password**
4. Username: `muminbook_prod` (or reuse existing user)
5. Password: Click **"Autogenerate Secure Password"** (copy this!)
6. Database User Privileges: **"Atlas Admin"** or **"Read and write to any database"**
7. Click **"Add User"**

### 1.3 Get Connection String

1. In MongoDB Atlas, go to **"Database"** (left sidebar)
2. Click **"Connect"** on your **Cluster0**
3. Choose **"Connect your application"**
4. Driver: **Node.js**, Version: **5.5 or later**
5. Copy the connection string:

```
mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
```

6. **Replace placeholders:**
   - `<username>` → Your database username
   - `<password>` → Your database password
   - Add database name after `.net/`: `muminbook`

**Final connection string example:**

```
mongodb+srv://muminbook_prod:YourPassword123@cluster0.abc123.mongodb.net/muminbook?retryWrites=true&w=majority
```

**✅ Save this! You'll need it for Render.**

**💡 Tip:** You can use the same database (muminbook) on Cluster0 for both development and production, or create separate databases like `muminbook_dev` and `muminbook_prod`.

---

## 🔧 Step 2: Render (Backend API)

### 2.1 Create Account

1. Go to [Render](https://render.com)
2. Sign up with **GitHub** (recommended for auto-deploy)
3. Authorize Render to access your repositories

### 2.2 Create Web Service

1. Click **"New +"** → **"Web Service"**
2. Connect your **muminbook** repository
3. Click **"Connect"**

### 2.3 Configure Service

**Basic Settings:**

```
Name: muminbook-backend
Region: Singapore (closest to India)
Branch: main
Runtime: Docker
Dockerfile Path: packages/backend/Dockerfile
Docker Context: .
```

**Environment:**

```
NODE_ENV: production
```

**Plan:** Free

### 2.4 Add Environment Variables

Click **"Advanced"** → **"Add Environment Variable"**

Add these one by one:

| Key                   | Value                    | Notes            |
| --------------------- | ------------------------ | ---------------- |
| `NODE_ENV`            | `production`             | Already set      |
| `PORT`                | `4004`                   | Render uses this |
| `MONGO_URI`           | `mongodb+srv://...`      | From Step 1.5    |
| `JWT_SECRET`          | Generate random          | See below        |
| `JWT_REFRESH_SECRET`  | Generate random          | See below        |
| `RESEND_API_KEY`      | Your Resend key          | From Resend.com  |
| `EMAIL_SENDER`        | `noreply@yourdomain.com` | Your email       |
| `APP_ORIGIN`          | `https://muminbook.com`  | Frontend origin  |
| `ADMIN_FIRSTNAME`     | `Admin`                  |                  |
| `ADMIN_LASTNAME`      | `User`                   |                  |
| `ADMIN_DATE_OF_BIRTH` | `1990-01-01`             |                  |
| `ADMIN_GENDER`        | `male`                   |                  |
| `ADMIN_EMAIL`         | `admin@example.com`      | Your admin email |
| `ADMIN_PASSWORD`      | Strong password          | Change this!     |

**Generate secrets (run locally):**

```bash
# JWT_SECRET
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# JWT_REFRESH_SECRET
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 2.5 Deploy

1. Click **"Create Web Service"**
2. Wait 5-10 minutes for build
3. Once deployed, you'll get a URL like:
   ```
   https://muminbook-backend.onrender.com
   ```
4. **Test it:** Visit `https://muminbook-backend.onrender.com/` (should show `{"status":"healthy"}`)

**⚠️ Important:** Free tier spins down after 15min inactivity (cold starts take 30-60s)

### 2.6 Configure Health Check

In Render dashboard:

1. Go to **"Settings"** → **"Health & Alerts"**
2. Health Check Path: `/`
3. Save Changes

---

## 🌐 Step 3: Cloudflare Pages (Frontend)

### 3.1 Connect GitHub and deploy

In **Workers & Pages**, create a **Pages** project and import the `Shahtr1/muminbook` repository. Use these production build settings. [Cloudflare Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/)

| Setting                | Value                                    |
| ---------------------- | ---------------------------------------- |
| Project name           | `muminbook`                              |
| Production branch      | `main`                                   |
| Framework preset       | `None`                                   |
| Root directory         | Leave blank to use the repository root   |
| Build command          | `npm run build:frontend`                 |
| Build output directory | `packages/frontend/dist`                 |
| `VITE_API_URL`         | `https://muminbook-backend.onrender.com` |

The build runs from the repository root so npm can install all workspaces and build the shared package. After **Save and Deploy**, check that `https://muminbook.pages.dev` loads. Cloudflare Pages serves `index.html` for client-side routes by default when the build has no top-level `404.html`. [Cloudflare Pages routing](https://developers.cloudflare.com/pages/configuration/serving-pages/#single-page-application-spa-rendering)

The [backend hosting switch](../packages/frontend/public/backend-hosting.json) enables startup checks and waiting tips for the configured Render Free API. When moving to always-on hosting, set `wakeUpEnabled` to `false` and deploy the frontend to Cloudflare Pages. Android builds with this feature fetch the same file from `muminbook.com`. Open clients check for updates on their next API use after the five-minute settings cache expires. Local development skips the startup checks.

### Schedule Quran content sync

The [Quran content sync workflow](../.github/workflows/quran-import.yml)
checks the Arabic Quran, Saheeh International, and Ibn Kathir, then refreshes
the chapter recitation catalog when due. A separate job in the same run checks
the HadeethEnc Arabic and English snapshots using their download URLs and ETags.
It publishes the hadith library after validation and pairs English translations
with the matching Arabic revision. That job uses `MONGO_URI`.
To sync manually, select `main` in **Run workflow**.
The daily schedule at 02:37 UTC dispatches a run on `main` with GitHub's
workflow token. Only the dispatched run connects to Atlas or Quran Foundation.
The workflow uses the [same commands as local recovery](SETUP.md#sync-quran-content).

Create the GitHub environment `quran-import-production` and restrict it to
`main`. Add the environment secrets `MONGO_URI`, `QF_CLIENT_ID`, and
`QF_CLIENT_SECRET` and, if needed, the environment variable `QF_SCOPE`.
Use the database serving Render and its approved network access. If the
GitHub runner cannot reach Atlas through that network, schedule the same
command on a trusted host with Atlas access.

When the runner and secrets are ready, set the repository variable
`QURAN_IMPORT_ENABLED` to `true` and run the workflow manually once. Check the
workflow logs for the results of each step. Verify that both editions have an active
generation in `quran_sync_state` and the recitation catalog is available in Sada.
If the job stops partway through an import, a new run resumes from the last
published checkpoint. An interrupted run's database lease expires after
30 minutes, after which another run can acquire it.

### 3.2 Attach the production domain

1. Add `muminbook.com` to the Cloudflare account that owns the Pages project. Review the imported DNS records and set the domain's registrar to the nameservers assigned by Cloudflare. [Cloudflare DNS setup](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/)
2. When the zone is active, go to **Workers & Pages → muminbook → Custom domains** and add `muminbook.com`. Wait for the custom domain to show **Active**. [Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)
3. In **Render → muminbook-backend → Environment**, set `APP_ORIGIN` to `https://muminbook.com` and choose **Save and deploy**. Render uses this origin for credentialed API requests and for account verification and password reset links. [Render environment variables](https://render.com/docs/configure-environment-variables)

### 3.3 Verify search and sharing

The web build writes `robots.txt`, `sitemap.xml`, and HTML for the public entry points. Cloudflare Pages serves the sign-in metadata at the root through an internal rewrite. The browser still uses the existing session check to take signed-in visitors to their dashboard and signed-out visitors to sign-in.

CI runs the SEO Playwright suite against the frontend build to check the HTML, sitemap, sharing assets, and both session flows. Run the same tests locally with `npx playwright test --config=playwright.seo.config.ts`. After a production deploy, verify that [robots.txt](https://muminbook.com/robots.txt) and [sitemap.xml](https://muminbook.com/sitemap.xml) serve their respective formats and inspect [the sign-in URL](https://muminbook.com/login) in Google Search Console. Submit `sitemap.xml` under **Sitemaps** in the verified Muminbook property. [Google's sitemap submission guide](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap#submit)

The sitemap and public metadata use the same [public page definitions](../packages/frontend/src/app/seo/publicPages.ts). Keep canonical URLs on the production domain. The fallback app document carries `noindex`, including for direct visits to account, workspace, and admin routes. Authentication still controls access to private data.

---

## 🔐 Environment Variables Reference

### Complete List for Each Service

#### MongoDB Atlas

- Created during setup (no env vars needed)

#### Render (Backend)

```env
NODE_ENV=production
PORT=4004
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/muminbook
JWT_SECRET=<64-char-random-hex>
JWT_REFRESH_SECRET=<64-char-random-hex>
RESEND_API_KEY=re_xxxxxxxxxxxxx
EMAIL_SENDER=noreply@yourdomain.com
APP_ORIGIN=https://muminbook.com
ADMIN_FIRSTNAME=Admin
ADMIN_LASTNAME=User
ADMIN_DATE_OF_BIRTH=1990-01-01
ADMIN_GENDER=male
ADMIN_EMAIL=admin@yourdomain.com
ADMIN_PASSWORD=<strong-password>
```

#### Cloudflare Pages (Frontend)

```env
VITE_API_URL=https://muminbook-backend.onrender.com
```

---

## ✨ Post-Deployment

### Test Your Deployment

1. **Health Check:**

   ```bash
   curl https://your-backend.onrender.com/
   # Should return: {"status":"healthy"}
   ```

2. **Open Frontend:**
   - Visit `https://muminbook.com`
   - Try logging in with admin credentials
   - Test a few features

3. **Check Database:**
   - In MongoDB Atlas, go to **"Collections"**
   - You should see data being created

### Enable Auto-Deploy

Merge the production pull request from `develop` into `main` after the required GitHub checks pass. Cloudflare Pages deploys the frontend and Render deploys the backend from `main`. See the [CI/CD guide](./CI-CD.md#on-merge-to-main).

### Monitor Services

- **Render Logs:** Dashboard → Logs (real-time)
- **Cloudflare Pages build logs** are under **Workers & Pages → muminbook → Deployments**.
- **MongoDB Metrics:** Atlas Dashboard → Metrics tab

---

## 🐛 Troubleshooting

### Backend Returns 500 Error

**Check Render logs:**

```
Dashboard → muminbook-backend → Logs
```

**Common issues:**

- ❌ MONGO_URI incorrect → Check connection string
- ❌ Missing env vars → Verify all variables set
- ❌ CORS error → Update APP_ORIGIN to match frontend URL

### Frontend Can't Connect to Backend

**Symptoms:** API requests fail, "Network Error"

**Solutions:**

1. Verify the production `VITE_API_URL` under **Cloudflare Pages → Settings → Variables and Secrets**.
2. Check Render backend is running (not sleeping)
3. Test backend directly: `curl https://your-backend.onrender.com/`
4. Redeploy frontend after changing env vars

### Cold Starts (Render Free Tier)

**Issue:** First request after 15min takes 30-60s

**Solutions:**

1. **Upgrade to paid plan** ($7/month - no cold starts)
2. **Use cron job to ping every 14 minutes:**
   ```bash
   # Use cron-job.org or UptimeRobot
   curl https://your-backend.onrender.com/
   ```
3. **Accept trade-off** (most free apps do this)

### Database Connection Timeout

**Check MongoDB Atlas:**

1. **Network Access** → Verify 0.0.0.0/0 allowed
2. **Database Users** → Verify user exists
3. **Connection String** → Verify format is correct

### CORS Errors

**Error:** "Access-Control-Allow-Origin"

**Solution:**

In Render, set `APP_ORIGIN` to the exact production frontend origin `https://muminbook.com` with no trailing slash. Redeploy Render to apply the change.

### Email Not Sending

**Check Resend:**

1. Verify `RESEND_API_KEY` is correct
2. Check Resend dashboard for errors
3. For production, verify your domain

### Build Fails on Render

**Check Dockerfile:**

1. Ensure `packages/backend/Dockerfile` exists
2. Test locally: `docker build -t test -f packages/backend/Dockerfile packages/backend`
3. Check Render logs for specific error

---

## 📊 Service Limits (Free Tier)

| Service              | Limit                                                                        | Notes                                 |
| -------------------- | ---------------------------------------------------------------------------- | ------------------------------------- |
| **MongoDB Atlas**    | 512MB storage                                                                | Enough for 100K+ documents            |
| **Render**           | 750 hours/month                                                              | One service = 24/7                    |
|                      | Spins down after 15min                                                       | First request slow                    |
|                      | 100GB bandwidth/month                                                        | Usually sufficient                    |
| **Cloudflare Pages** | See [Pages limits](https://developers.cloudflare.com/pages/platform/limits/) | Applies to frontend builds and assets |

---

## 🚀 Next Steps

### Production Checklist

- [ ] Custom domain configured
- [ ] SSL certificates verified
- [ ] Email domain verified (Resend)
- [ ] Monitoring setup (UptimeRobot)
- [ ] Backup strategy for MongoDB
- [ ] Error tracking (Sentry - optional)
- [ ] Admin password changed from default
- [ ] All secrets rotated from development

### Upgrade Options (When Needed)

**When to upgrade:**

- 🔴 Atlas M0 storage full (512MB) → **$9/month for 2GB**
- 🔴 Cold starts unacceptable → **Render $7/month**
- 🔴 Build quota reached → review the [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/)

---

## Account deletion and backup restores

Permanent deletion blocks access as soon as it is confirmed. The backend retries removal from the live database while it is running. It removes the account only after the application data cleanup succeeds. Explorer keeps references to externally hosted files, so deleting an Explorer record removes the reference from Muminbook. Family Tree is a shared catalog and currently has no account-owned records.

Before enabling production backups or restoring an existing snapshot, record the backup expiry schedule and confirm the email provider’s retention and deletion options. Delete exported backups after their approved retention window and restrict access while they are retained. Requests to remove copies held by the email provider follow that provider’s process.

Restore snapshots into an isolated database with public access disabled. Reconcile account records against the current production database or an authoritative record of completed and pending deletions before switching traffic. Purge affected IDs across the same collections as the application deletion job, then verify that their accounts, sessions, and owned records are absent. Keep the restored instance isolated when the deletion history cannot be verified.

## 📚 Additional Resources

- [MongoDB Atlas Docs](https://docs.atlas.mongodb.com/)
- [Render Docs](https://render.com/docs)
- [Cloudflare Pages Docs](https://developers.cloudflare.com/pages/)
- [Docker Deployment Guide](./DOCKER.md)

---

**🎉 Congratulations!** Your app is now live in production!

**URLs to save:**

- Frontend: `https://muminbook.com`
- Backend: `https://muminbook-backend.onrender.com`
- Database: MongoDB Atlas dashboard

Share your app and enjoy! 🚀
