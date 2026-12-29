# 🚀 Setup Guide

This guide will help you set up Muminbook for local development.

## 📋 Table of Contents

- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Database Setup](#database-setup)
- [Environment Configuration](#environment-configuration)
- [Sync Quran content](#sync-quran-content)
- [Email Service Setup](#email-service-setup)
- [Running the Application](#running-the-application)
- [Verification](#verification)
- [Troubleshooting](#troubleshooting)

## ✅ Prerequisites

### Required Software

1. **Node.js** (v18.20.5 or higher)

   ```bash
   # Check your version
   node --version

   # Install using nvm (recommended)
   nvm install 18.20.5
   nvm use
   ```

2. **npm** (v9.0.0 or higher)

   ```bash
   npm --version
   ```

3. **Git**

   ```bash
   git --version
   ```

4. **MongoDB** (Choose one option below)

### IDE Recommendations

- **VS Code** with extensions:
  - ESLint
  - Prettier
  - EditorConfig
  - MongoDB for VS Code
  - Thunder Client (API testing)

## 📥 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/Shahtr1/muminbook.git
cd muminbook
```

### 2. Use Correct Node Version

```bash
# If using nvm
nvm use
```

### 3. Install Dependencies

```bash
# Install all packages (backend + frontend)
npm install
```

This will install dependencies for both packages using NPM workspaces. You should see:

- Root dependencies (concurrently)
- Backend dependencies (Express, Mongoose, etc.)
- Frontend dependencies (React, Vite, Chakra UI, etc.)

## 🗄️ Database Setup

### Option 1: MongoDB Atlas (Recommended for Development)

**Free Tier:** 512 MB storage, no credit card required

1. **Create Account**
   - Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
   - Sign up for free account

2. **Create Cluster**
   - Choose "Shared" (FREE tier)
   - Select closest region
   - Click "Create Cluster"

3. **Database Access**
   - Go to "Database Access"
   - Click "Add New Database User"
   - Set username and password (save these!)
   - Select "Built-in Role: Read and write to any database"

4. **Network Access**
   - Go to "Network Access"
   - Click "Add IP Address"
   - Choose "Allow Access from Anywhere" (for development)
   - Click "Confirm"

5. **Get Connection String**
   - Go to "Database" → "Connect"
   - Choose "Connect your application"
   - Copy the connection string
   - Replace `<password>` with your actual password

   Example:

   ```
   mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/muminbook?retryWrites=true&w=majority
   ```

### Option 2: Local MongoDB

1. **Install MongoDB Community Edition**

   **macOS (Homebrew):**

   ```bash
   brew tap mongodb/brew
   brew install mongodb-community
   brew services start mongodb-community
   ```

   **Windows:**
   - Download from [MongoDB Download Center](https://www.mongodb.com/try/download/community)
   - Run installer
   - MongoDB Compass is included

   **Linux (Ubuntu):**

   ```bash
   wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
   echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
   sudo apt-get update
   sudo apt-get install -y mongodb-org
   sudo systemctl start mongod
   ```

2. **Verify Installation**

   ```bash
   mongo --version
   # or
   mongosh --version
   ```

3. **Connection String**
   ```
   mongodb://localhost:27017/muminbook
   ```

## ⚙️ Environment Configuration

### Backend Environment

1. **Copy Sample File**

   ```bash
   cp packages/backend/sample.env packages/backend/.env
   ```

2. **Edit `packages/backend/.env`**

   ```env
   # Server Configuration
   NODE_ENV=development
   PORT=5000

   # Database
   MONGO_URI=mongodb://localhost:27017/muminbook
   # OR for MongoDB Atlas:
   # MONGO_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/muminbook?retryWrites=true&w=majority

   # JWT Secrets (Generate secure random strings)
   JWT_ACCESS_SECRET=your_super_secret_access_token_key_here
   JWT_REFRESH_SECRET=your_super_secret_refresh_token_key_here

   # JWT Expiration
   JWT_ACCESS_EXPIRES_IN=15m
   JWT_REFRESH_EXPIRES_IN=7d

   # Frontend URL (for CORS and email links)
   APP_ORIGIN=http://localhost:5173

   # Admin User (First user with admin role)
   ADMIN_EMAIL=admin@muminbook.com
   ADMIN_PASSWORD=changeme123
   ```

### Generating Secure Secrets

**JWT Secrets:**

```bash
# Generate random string (Node.js)
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Or use OpenSSL
openssl rand -hex 64
```

### Frontend Environment

1. **Copy Sample File**

   ```bash
   cp packages/frontend/sample.env packages/frontend/.env
   ```

2. **Edit `packages/frontend/.env`**

   ```env
   # Backend API URL
   VITE_API_URL=http://localhost:5000

   # App Configuration
   VITE_APP_NAME=Muminbook
   VITE_APP_VERSION=1.0.0
   ```

## Product limits

Sign in as an administrator and open **Admin / Config** (`/admin/config`). Seven product limits are stored in the MongoDB `productconfigs` collection. The first read initializes the defaults; no environment variables or backend restart are needed. Only authenticated administrators can read or change the configuration endpoints.

| Setting               | Default | Purpose                                      |
| --------------------- | ------: | -------------------------------------------- |
| Open windows          |       5 | Open app windows                             |
| Tabs per Suhuf        |       5 | Books and files in one Suhuf workspace       |
| Lines per document    |     300 | Explicit lines, excluding visual wrapping    |
| Items per copy        |     500 | Files and folders in a single copy operation |
| Name length           |     100 | File and folder name characters              |
| Document size (bytes) |   64000 | Serialized rich-text content size            |
| Quick access folders  |       5 | Recently accessed Explorer folders           |

Save configuration to apply it to subsequent server requests across server processes. Reload open apps to receive the current browser limits. Concurrent admin edits use a revision check: reload settings if someone else saved first. Updates record the administrator and an audit entry. Lowering a limit does not delete files or close existing tabs; documents above a new limit must be shortened before saving.

Supported ranges appear beside each field. Database and document schema safeguards, authentication rules, and the shape of Quran source data remain fixed validation constraints.

## Sync Quran content

Set `QF_CLIENT_ID` and `QF_CLIENT_SECRET` in `packages/backend/.env` or in the
backend environment. The default scope is `content`. If your Developer Console
assigns a different content scope, set `QF_SCOPE` to that value.

The web server seeds the Surah and Juz catalogs at startup. The Quran import
runs as a separate command from the repository root.

```bash
npm run quran:sync:job -w @muminbook/backend
```

The job also seeds the division catalogs so it can run against an empty
database. It publishes the Arabic edition before it imports Saheeh International
and retries a failed step after 30 seconds and then after two minutes. The web
server can run before the import finishes. Quran reading becomes available when
the first complete edition is published.

Saheeh International is imported from Quran Foundation Content Sync resource
`translations:20` after the Arabic edition is available. The book page API includes
translator footnotes alongside the text. In Suhuf, select a footnote number
to open its note in the translation reader’s bottom bar.

From the repository root, verify the live data without writing to MongoDB, then
publish it to the database configured by `MONGO_URI`.

```bash
npm run quran:sync -w @muminbook/backend -- --check
npm run quran:sync -w @muminbook/backend
```

To check or publish Saheeh International separately, use these commands.
The check reads canonical ayah keys from the database named by `MONGO_URI`.

```bash
npm run quran:sync -w @muminbook/backend -- --sahih --check
npm run quran:sync -w @muminbook/backend -- --sahih
```

Ibn Kathir — Abridged is imported from Content Sync resource `tafsirs:169`.
The scheduled job imports it after the Arabic Quran and Saheeh International.
It is listed in Library once a generation is published. The reader uses the existing
Quran sidebar and opens the commentary covering the selected ayah.
Run these commands against the intended Quran database to verify without publishing,
or to sync the edition independently.

```bash
npm run quran:sync -w @muminbook/backend -- --ibn-kathir --check
npm run quran:sync -w @muminbook/backend -- --ibn-kathir
```

The reader uses IndoPak Nastaleeq from the published `quran_synced_ayat`
collection. A failed refresh leaves the last complete edition available. If
Quran Foundation withdraws its edition and the withdrawal is applied, the reader
returns an unavailable state until a new edition is published.

Rerun the same publish command for refreshes. It checks the saved Content Sync
token and downloads fresh snapshots when the tracked data changes. Run it at
least every seven days where Quran Foundation Content is served. The import job
and single-edition publish commands share a database lease. Keep snapshots and
credentials out of source control.

In production, run **Quran content sync** from GitHub Actions. The workflow
logs the outcome for each edition and the recitation catalog. To refresh the
chapter recitation catalog from a separate process, run this command from the
repository root.

```bash
npm run quran:sync -w @muminbook/backend -- --recitations
```

The command refreshes a missing catalog, one at least seven days old, or one
that still contains excluded recording sets. Sada and Suhuf share the
Murattal and Mujawwad catalog, including Quran Foundation’s beta labels.
Catalog sync and the API both exclude streaming-only editions.
Chapter audio URLs and timings are fetched and cached at first playback.
They are revalidated on the next request after a catalog refresh. Audio is
streamed from Quran Foundation?s CDN.

Quran data, chapter recitations, and the IndoPak Nastaleeq font are provided by Quran Foundation.
[Content Sync documentation](https://api-docs.quran.foundation/docs/tutorials/content-sync/getting-started/),
[font rendering guide](https://api-docs.quran.foundation/docs/tutorials/fonts/font-rendering/),
and [Developer Terms](https://api-docs.quran.foundation/legal/developer-terms/).

## 📧 Email Service Setup

### Local email with Mailpit

From the repository root, start the local inbox with Docker running.

```bash
docker compose -f compose.mailpit.yml up -d
```

With `NODE_ENV=development`, Muminbook captures emails in Mailpit. Open `http://localhost:8025` to see the rendered HTML and plain text. This works for test addresses such as `invitee@example.test` and uses no Resend quota or credentials. Keep `APP_ORIGIN=http://localhost:5173` in `packages/backend/.env` so email links open your local site.

Start with **Admin → Users** and invite a fresh test address. Open the email in Mailpit, follow **Create your account** in a private browser window, and register with the invited address. Return to Admin to check that the invitation is accepted. The same inbox captures password resets, email verification, recovery and confirmation codes, and account notices. A production delivery test is still needed to check Gmail or Outlook rendering and inbox placement.

### Production email with Resend

1. **Create Account**
   - Go to [Resend.com](https://resend.com)
   - Sign up for free account
   - Free tier: 100 emails/day, 3,000/month

2. **Add and verify your sending domain**

3. **Generate API Key**
   - Go to "API Keys"
   - Click "Create API Key"
   - Name it (e.g., "Muminbook Production")
   - Copy the key (starts with `re_`)
   - Set it as `RESEND_API_KEY` in your production backend environment and set `EMAIL_SENDER` to an address on the verified domain.

## 🚀 Running the Application

### Start Both Servers

```bash
npm run dev
```

This starts:

- **Backend:** http://localhost:5000
- **Frontend:** http://localhost:5173

### Start Individually

```bash
# Backend only
npm run backend

# Frontend only
npm run frontend
```

### Expected Output

**Backend:**

```
> ts-node-dev --files src/index.ts express.d.ts

[INFO] Server started on http://localhost:5000
[INFO] Database connected successfully
[INFO] Scheduled jobs initialized
```

**Frontend:**

```
VITE v6.0.5  ready in 1234 ms

➜  Local:   http://localhost:5173/
➜  Network: http://192.168.1.x:5173/
```

## ✓ Verification

### 1. Backend Health Check

```bash
curl http://localhost:5000/
# Expected: {"status":"healthy"}
```

Or visit http://localhost:5000/ in browser.

### 2. Database Connection

Check backend console for:

```
[INFO] Database connected successfully
```

### 3. Frontend Access

Open http://localhost:5173/ in browser. You should see the Muminbook homepage.

### 4. API Test

Try registering a new user:

```bash
curl -X POST http://localhost:5000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test123!@#",
    "name": "Test User"
  }'
```

## 🔧 Troubleshooting

### "Cannot find module" Errors

```bash
# Clean and reinstall
npm run clean:install
```

### Port Already in Use

```bash
# Find and kill process on port 5000
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# macOS/Linux
lsof -ti:5000 | xargs kill -9

# Or change port in .env
PORT=5001
```

### MongoDB Connection Failed

**Local MongoDB:**

```bash
# Check if MongoDB is running
# macOS
brew services list

# Linux
sudo systemctl status mongod

# Windows - check Services app
```

**MongoDB Atlas:**

- Verify IP address is whitelisted
- Check username/password in connection string
- Ensure network connectivity

### CORS Errors

Make sure `APP_ORIGIN` in backend `.env` matches frontend URL:

```env
APP_ORIGIN=http://localhost:5173
```

### Email Sending Fails

- In development, check that Mailpit is running at `http://localhost:8025` and that the backend uses `NODE_ENV=development`.
- In production, check the verified sending address, `RESEND_API_KEY`, and the Resend request logs.

### Frontend Can't Connect to Backend

1. Check backend is running on port 5000
2. Verify `VITE_API_URL` in frontend `.env`
3. Check browser console for specific errors

### Build Errors

```bash
# Backend TypeScript errors
cd packages/backend
npm run build

# Frontend build errors
cd packages/frontend
npm run build
```

## 📚 Next Steps

Once setup is complete:

1. **Read the docs:**
   - [API Documentation](API.md)
   - [Development Guide](DEVELOPMENT.md)
   - [Architecture Overview](ARCHITECTURE.md)

2. **Explore the code:**
   - Backend: `packages/backend/src/`
   - Frontend: `packages/frontend/src/`

3. **Start contributing:**
   - See [CONTRIBUTING.md](../CONTRIBUTING.md)

## 🆘 Still Having Issues?

- Check [GitHub Issues](https://github.com/Shahtr1/muminbook/issues)
- Start a [Discussion](https://github.com/Shahtr1/muminbook/discussions)
- Review [Common Errors](DEVELOPMENT.md#common-errors)

---

**Happy coding! May your development be smooth and your bugs be few. 🚀**
