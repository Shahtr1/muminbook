# CI/CD Setup - Simplified for Solo Development

## 🎯 What You Have

A **streamlined GitHub Actions CI pipeline** perfect for solo development:

- ✅ **Automated Testing** - Backend, frontend, and end-to-end checks
- ✅ **Code Quality Checks** - Linting and formatting
- ✅ **Build Verification** - Ensures code compiles
- ✅ **PR Validation** - Title format and dependency review

---

## 📁 What We Created

### GitHub Workflows

1. **`.github/workflows/ci.yml`** - Main CI Pipeline
   - Runs backend and frontend tests
   - Linting and formatting checks
   - Build verification for backend and frontend
   - Code coverage reporting
   - **Execution time:** ~5-7 minutes

2. **`.github/workflows/pr-checks.yml`** - PR Validation
   - PR title format enforcement (conventional commits)
   - Dependency security review
   - Backend TypeScript check for PRs outside `main` and `develop`
   - **Execution time:** ~4-6 minutes

3. **`.github/workflows/mobile-android.yml`** - Android build verification
   - Called by the CI Pipeline using the shared changed-path selector, with a full Android check on protected branch pushes, manual runs, and unavailable comparisons
   - Runs Android unit tests and lint, then builds a debug APK using a placeholder API URL

4. **`.github/workflows/android-release.yml`** - Android APK publishing
   - Run manually from `main` to build, sign, and publish an APK to GitHub Releases
   - See [Android releases](MOBILE.md#android-releases) for the repository variable and signing secrets

## 🚀 Quick Setup (5 minutes)

### Step 1: Commit the CI Files

```bash
git switch -c feature/ci-updates
git add .github/ docs/ README.md
git commit -m "ci: Update GitHub Actions workflows"
git push -u origin feature/ci-updates
```

### Step 2: Enable GitHub Actions

1. Go to your repository on GitHub
2. **Settings** → **Actions** → **General**
3. Enable GitHub Actions for the repository.

### Step 3: Check the Branch Rules

Open **Settings → Rules → Rulesets**. The active rules for `develop` and `main` require a pull request, one approving review, and an up-to-date branch. Both rulesets expect these exact check names.

- `All Checks Passed`
- `Backend Tests`
- `Frontend Tests`
- `Lint & Format Check`
- `All PR Checks Passed`
- `npm dependency audit`
- `CodeQL (JavaScript and TypeScript)`

Both rulesets also require CodeQL results, with security alerts set to **High or higher** and other alerts set to **Errors**. The npm audit and dependency review use the high-severity threshold.

Resolve review conversations before merging into `main`. That ruleset also restricts who can update the branch.

### Step 4: Watch It Work!

1. Go to **Actions** tab in GitHub
2. You should see "CI Pipeline" running
3. Click on it to watch real-time logs
4. ✅ All jobs should pass!

---

## 📊 What Happens Automatically

### On Every Push to `develop` or `main`:

```
CI Pipeline Runs:
├─ Lint & Format Check (~30 sec)
│  ├─ ESLint validation
│  └─ Prettier formatting check
│
├─ Backend Tests
│  ├─ Backend test suite
│  └─ Coverage report generated
│
├─ Frontend Tests
│  ├─ Frontend test suite
│  └─ Coverage report generated
│
├─ Build Backend (~1 min)
│  ├─ TypeScript compilation
│  └─ Build artifacts saved
│
├─ Build Frontend (~1 min)
│  ├─ Vite production build
│  └─ Build artifacts saved
│
└─ Full browser test suite

Total: ~5-7 minutes
```

### On Pull Requests:

```
PR Checks Run:
├─ PR Title Check
│  └─ Enforces: feat|fix|docs|style|refactor|perf|test|ci|chore: Description
│
├─ Dependency Review
│  └─ Scans for security issues
│
└─ Code Quality
   └─ Backend TypeScript check

Total: ~4-6 minutes
```

The CI Pipeline always checks lint and formatting. When selected, the frontend runs its complete Vitest suite with coverage and the backend runs its isolated per-file test run and coverage run. The backend build checks TypeScript for affected PRs into `main` and `develop`. On ready-for-review PRs from this repository, **Test Coverage Report** combines the selected Core, backend, and frontend LCOV artifacts and labels the coverage comment with the covered workspaces and tested commit.

The lint job also exercises the shared Core workspace tests whenever Core is selected. The frontend build runs the SEO checks against the generated site. **All Checks Passed** validates all job selections, requires success from every selected check, and rejects missing or unexpected job results. The selector uses the full changed-path comparison for each PR and runs every check on protected branch pushes, manual runs, shared dependencies, and unavailable comparisons.

### On Merge to `main`

Open a pull request from `develop` into `main`. Wait for the required checks and review before merging. The web deployment integrations run after the merge. Android APK publishing is a separate manual workflow. See [Android releases](MOBILE.md#android-releases).

---

## 🎯 What You Get

### Immediate Benefits (No Extra Config)

✅ **Catch bugs before production**

- Backend and frontend tests run automatically
- If tests fail, code can't be merged
- Prevents broken code in main branch

✅ **Maintain code quality**

- Enforces consistent formatting
- Enforces coding standards
- TypeScript errors caught early

✅ **Security monitoring**

- Scans for vulnerable dependencies
- Alerts you to security issues
- Dependency review runs on pull requests

✅ **Better workflow**

- PR titles follow standard format
- Coverage reports show test quality
- Encourages smaller, focused PRs

✅ **Peace of mind**

- Code is automatically tested
- Build errors caught early
- No surprises in production

### Your Deployment Flow

```
Old way (manual):
1. Write code
2. Run tests manually (maybe forget?)
3. Push to GitHub
4. Hope nothing breaks
5. Manually check Render and Cloudflare Pages

New way (automated):
1. Write code
2. Push to GitHub
3. ✅ CI runs backend and frontend tests
4. ✅ CI validates build
5. ✅ CI checks code quality
6. A merge into main triggers Render and Cloudflare Pages deployments
7. Done! 🎉
```

---

## 💡 Tips for Solo Development

### Working with PRs

Even though you're solo, PRs are still useful:

```bash
# Create feature branch
git checkout -b feature/add-new-feature

# Make changes and commit
git add .
git commit -m "feat: Add new feature"
git push origin feature/add-new-feature

# Create PR on GitHub
# CI runs automatically
# Review the checks
# Merge when green ✅
```

**Why?**

- CI validates everything before merge
- Clear history of what changed
- Can easily revert if needed

### Quick Fixes

Use a `feature/*` branch and open a pull request into `develop`. Promote the reviewed change through a pull request into `main`.

### Conventional Commit Format

Use this format for clear history:

```bash
feat: Add user profile page
fix: Resolve login timeout issue
docs: Update API documentation
test: Add auth service tests
refactor: Simplify database queries
perf: Optimize image loading
style: Format code with Prettier
ci: Update GitHub Actions workflow
chore: Update dependencies
```

---

## 🐛 Troubleshooting

### Tests Fail in CI but Pass Locally

**Common causes:**

1. Environment variables missing
2. Different Node.js version
3. Missing dependencies

**Solution:**

```bash
# Match Node.js version
nvm use 18

# Clean install
rm -rf node_modules package-lock.json
npm install
npm test

# If passes, commit package-lock.json
git add package-lock.json
git commit -m "chore: Update package-lock.json"
git push
```

### Build Fails in CI

**Check:**

1. Build logs in Actions → Artifacts
2. Environment variables are set
3. Dependencies are installed

**Solution:**

```bash
# Test build locally
npm run build:backend
npm run build:frontend

# If fails locally, fix the error
# If passes locally but fails in CI, check Node version
```

### PR Checks Fail

**PR Title Format:**

```
❌ Bad: "Fixed stuff"
✅ Good: "fix: Resolve authentication bug"

❌ Bad: "added feature"
✅ Good: "feat: Add user dashboard"
```

### Production Deployments Missing

GitHub Actions validates the changes. After a merge into `main`, Render and Cloudflare Pages each start their own deployment. Check the connected repository and production branch in each service if a deployment is missing.

**Check deployment status:**

- Render: Dashboard → Service → Events
- Cloudflare: Workers & Pages → muminbook → Deployments

---

## 📊 Monitoring

### View CI Results

```
GitHub → Actions tab
├─ See all workflow runs
├─ Click on a run to see details
├─ View logs for each job
└─ Download build artifacts
```

### Check Test Coverage

```
GitHub → Actions → CI Pipeline run
├─ Click on "Backend Tests" or "Frontend Tests"
├─ Expand the "Run tests with coverage" step
└─ See coverage report
```

### Security Alerts

The Security workflow runs CodeQL on JavaScript and TypeScript and audits the npm lockfile for known vulnerabilities. It runs on pull requests and pushes targeting `develop` or `main`, and weekly on the default branch. Dependency Review checks new or changed dependencies in pull requests.

In the repository's **Settings → Advanced Security**, enable **Dependabot alerts**, **Dependabot security updates**, and **Push protection**. The checked-in Dependabot configuration groups npm security fixes into a single pull request. The checked-in Security workflow configures CodeQL.

```
GitHub → Security tab
├─ Dependabot alerts (if enabled)
├─ Code scanning alerts
└─ Secret scanning alerts
```

---

## ✅ Success Checklist

After setup, you should see:

- [ ] ✅ CI badge shows "passing" on README
- [ ] ✅ All 188 tests run on every push
- [ ] ✅ PRs automatically labeled
- [ ] ✅ Code quality enforced
- [ ] ✅ Security scanning active
- [ ] ✅ Render auto-deploys from main
- [ ] ✅ Cloudflare Pages auto-deploys from `main`

---

## 🎉 You're All Set!

Your CI/CD pipeline is:

- ✅ Simple (just 2 workflows)
- ✅ Fast (~5-7 minutes)
- ✅ Comprehensive (tests, lint, build, security)
- ✅ Automated (no manual steps)

### What Happens Now:

1. **You write code** → Push to GitHub
2. **CI validates** → Runs 188 tests, checks quality
3. **You merge to main** → Render and Cloudflare Pages auto-deploy
4. **Done!** → No manual deployment needed

**Happy coding! 🚀**
