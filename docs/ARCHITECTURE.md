# 🏗️ Architecture Overview

This document describes the technical architecture, design decisions, and patterns used in Muminbook.

## 📋 Table of Contents

- [Repository map](#repository-map)
- [Workspace hierarchy](#workspace-hierarchy)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Backend Architecture](#backend-architecture)
- [Frontend Architecture](#frontend-architecture)
- [Database Design](#database-design)
- [Authentication Flow](#authentication-flow)
- [Design Decisions](#design-decisions)
- [Security](#security)
- [Performance](#performance)

---

## Repository map

Start with the feature you want to change. Each feature keeps its related pages, API calls, and tests together.

| Area                        | Start here                                                                                                                                                                                                             |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App startup and routes      | [Frontend entry](../packages/frontend/src/main.tsx), [app routes](../packages/frontend/src/app/routes.tsx), [backend entry](../packages/backend/src/index.ts), [Express routes](../packages/backend/src/app.routes.ts) |
| Files, folders, and Trash   | [Explorer UI](../packages/explorer/src), [Explorer API](../packages/explorer/server/src)                                                                                                                               |
| Quran reading and divisions | [Reading UI](../packages/platform/web/src/reading), [Books API](../packages/backend/src/features/books)                                                                                                                |
| Suhuf workspace and windows | [Suhuf UI](../packages/suhuf/src), [Suhuf API](../packages/suhuf/server/src)                                                                                                                                           |
| Sign-in and verification    | [Auth UI](../packages/frontend/src/features/auth), [Auth API](../packages/backend/src/features/auth)                                                                                                                   |
| Account and sessions        | [Account UI](../packages/frontend/src/features/account), [Account API](../packages/backend/src/features/account)                                                                                                       |
| Admin and UI Studio         | [Admin UI](../packages/admin/src), [Admin API and audit](../packages/admin/server/src), [host registrations](../packages/frontend/src/app/admin/UiStudioRoute.tsx)                                                     |
| Family tree                 | [Family tree UI](../packages/frontend/src/features/family-tree), [Family tree API](../packages/backend/src/features/family-tree)                                                                                       |
| Android prayer reminders    | [Prayer screens and Capacitor bridge](../packages/frontend/src/features/prayers), [native Android code](../packages/frontend/android/app/src/main/java/com/muminbook/app/prayers)                                      |

A file creation starts in [ExplorerToolbar](../packages/explorer/src/components/toolbar/ExplorerToolbar.tsx), calls [useCreateResource](../packages/explorer/src/hooks/useCreateResource.ts), and sends the request through [resources.service](../packages/explorer/src/files/resources.service.ts). On the server, follow [resource.route](../packages/explorer/server/src/routes/resource.route.ts) to [resource.controller](../packages/explorer/server/src/controllers/resource.controller.ts) and [create-resource.service](../packages/explorer/server/src/services/create-resource.service.ts).

Admin, Suhuf, and Explorer are private npm workspaces. Each owns its UI and assets in `src/`, its API and models in a nested `server/src/` workspace, and tests alongside its code. App workspaces import shared platform APIs. The Muminbook frontend and backend compose apps through their public exports. The frontend configures transport and passes app-owned previews and design metadata to Admin's UI Studio. The backend authenticates requests, supplies account operations to Admin, and registers Suhuf's window creation callback. Tests that run the whole app live in [e2e](../e2e).

The [platform workspaces](../packages/platform) provide code used across apps. [Web](../packages/platform/web) owns the design system, file tree, and reading UI. [Server](../packages/platform/server) owns HTTP and request helpers. [Core](../packages/platform/core) runs in the browser and on the server and includes [Quran division definitions](../packages/platform/core/src/reading/quran.ts) and date helpers. The `npm run lint:boundaries` check enforces this dependency direction in CI.

## Workspace hierarchy

All workspaces keep implementation in `src/`, package metadata and build configuration at the root, and compiled output in `dist/` when they have a separate build. Put workspace tooling in `scripts/` and tests in the owning module's `__tests__/` directory. Keep Vite public assets and the Capacitor native projects in their tool-defined locations.

| Workspaces                                                                                                                                           | Implementation                                                                                    |
| ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| [Frontend](../packages/frontend/src) and [Backend](../packages/backend/src)                                                                          | Host startup, routing, application integrations, and features that belong to Muminbook itself     |
| [Admin](../packages/admin/src), [Explorer](../packages/explorer/src), [Sada](../packages/sada/src), and [Suhuf](../packages/suhuf/src)               | App-owned UI and behavior, organized by feature or responsibility                                 |
| [Admin server](../packages/admin/server/src), [Explorer server](../packages/explorer/server/src), and [Suhuf server](../packages/suhuf/server/src)   | App-owned routes, controllers, services, models, and validation under each app's server workspace |
| [Platform Web](../packages/platform/web/src), [Platform Server](../packages/platform/server/src), and [Platform Core](../packages/platform/core/src) | Shared browser, Node, and cross-runtime capabilities, respectively                                |

Start a feature with the smallest folder structure it needs. Group implementation first by the feature that owns it, then by role within that feature when useful. Package manifests define the public entry points, so internal files can move without changing the imports other workspaces use. This follows the same principles as [Backstage's host and plugin packages](https://backstage.io/docs/golden-path/create-app/understand-project/) and [VS Code's runtime layers and workbench contributions](https://github.com/microsoft/vscode-wiki/blob/main/Source-Code-Organization.md).

### Composition and replaceable behavior

The front and backend hosts choose concrete apps and cross-workspace services near startup. Consumers receive typed capabilities through React props, providers, or function parameters. A strategy is a function the consumer calls when behavior varies, such as preparing a window or exporting one app's account data. [Dependency injection](https://martinfowler.com/articles/injection.html) · [Backstage service contracts](https://backstage.io/docs/backend-system/architecture/services/)

| Boundary                        | Composition and contract                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Browser windows                 | [AppRouteComposition](../packages/frontend/src/app/bootstrap/AppRouteComposition.tsx) pairs installed apps with their route elements. The [router](../packages/frontend/src/app/routes.tsx) and [window shell](../packages/frontend/src/app/shell/AppContainer.tsx) receive registrations and callbacks.                                                              |
| Express apps                    | [composeAppRoutes](../packages/backend/src/bootstrap/composeAppRoutes.ts) supplies router instances and app strategies. [Route registration](../packages/backend/src/app.routes.ts) keeps URL mounts, authorization, and rate limits together.                                                                                                                        |
| Account data                    | [Account data composition](../packages/backend/src/bootstrap/accountData.ts) supplies the app-specific exports and deletion operations. The account feature owns streaming, account checks, and the lifecycle.                                                                                                                                                        |
| UI Studio and platform services | [UI Studio](../packages/frontend/src/app/admin/UiStudioRoute.tsx) receives app-owned contributions. Browser startup registers the shared [HTTP transport](../packages/platform/web/src/transport.ts) and the Android document exporter. Server features receive the account resolver from [request middleware](../packages/platform/server/src/http/requestOwner.ts). |

The frontend registers app hooks explicitly so React can call them in a stable order. Apps with static behavior can supply plain registration objects. Tests can supply their own window contributions, routers, or data strategies while exercising the same routing and lifecycle code used in production.

Frontend adapters for Sada and Suhuf live together under [`app/window-apps/`](../packages/frontend/src/app/window-apps). Each app's reusable code stays in its own workspace, and [`app/windows/`](../packages/frontend/src/app/windows) contains the shared window contract and behavior.

---

## 🎯 System Architecture

Muminbook follows a **client-server architecture** with clear separation between frontend and backend.

```
┌──────────────────────────────────────────────────────────────┐
│                      CLIENT LAYER                             │
│  ┌────────────────────────────────────────────────────────┐  │
│  │            React SPA (Vite + Chakra UI)                │  │
│  │   - Component-based UI                                  │  │
│  │   - React Query for state management                   │  │
│  │   - Client-side routing                                │  │
│  └────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
                            ▼ HTTP/REST
┌──────────────────────────────────────────────────────────────┐
│                     API GATEWAY LAYER                         │
│  ┌────────────────────────────────────────────────────────┐  │
│  │               Express.js REST API                       │  │
│  │   - CORS handling                                       │  │
│  │   - Authentication middleware                           │  │
│  │   - Error handling                                      │  │
│  │   - Rate limiting                                       │  │
│  └────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
                            ▼
┌──────────────────────────────────────────────────────────────┐
│                   APPLICATION LAYER                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ Controllers  │→ │  Services    │→ │   Models     │       │
│  │ (HTTP Logic) │  │ (Business)   │  │ (Mongoose)   │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└──────────────────────────────────────────────────────────────┘
                            ▼
┌──────────────────────────────────────────────────────────────┐
│                      DATA LAYER                               │
│  ┌────────────────────────────────────────────────────────┐  │
│  │                   MongoDB Database                      │  │
│  │   - Users, Sessions, Resources, Quran Data             │  │
│  └────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
                            ▼
┌──────────────────────────────────────────────────────────────┐
│                   EXTERNAL SERVICES                           │
│  ┌──────────────┐  ┌──────────────┐                          │
│  │   Resend     │  │  Email       │                          │
│  │   (Email)    │  │  Templates   │                          │
│  └──────────────┘  └──────────────┘                          │
└──────────────────────────────────────────────────────────────┘
```

---

## 🛠️ Technology Stack

### Backend

| Technology     | Version  | Purpose                    |
| -------------- | -------- | -------------------------- |
| **Node.js**    | 18.20.5+ | Runtime environment        |
| **Express**    | 4.21.2   | Web framework              |
| **TypeScript** | 5.7.3    | Type safety                |
| **MongoDB**    | 6.12.0   | Database                   |
| **Mongoose**   | 8.9.5    | ODM (Object Data Modeling) |
| **Zod**        | 3.24.1   | Schema validation          |
| **JWT**        | 9.0.2    | Authentication tokens      |
| **Bcrypt**     | 5.1.1    | Password hashing           |
| **Resend**     | 4.1.1    | Email service              |
| **Node-cron**  | 3.0.3    | Scheduled jobs             |

### Frontend

| Technology        | Version | Purpose                    |
| ----------------- | ------- | -------------------------- |
| **React**         | 18.3.1  | UI library                 |
| **Vite**          | 6.0.5   | Build tool & dev server    |
| **Chakra UI**     | 2.10.6  | Component library          |
| **React Query**   | 5.65.1  | Server state management    |
| **React Router**  | 7.1.3   | Client-side routing        |
| **Axios**         | 1.7.9   | HTTP client                |
| **Monaco Editor** | 4.7.0   | Code editor component      |
| **React Flow**    | 11.11.4 | Diagram/flow visualization |
| **Framer Motion** | 12.0.6  | Animations                 |

---

## 🔧 Backend Architecture

### Feature folders

Each folder under [features](../packages/backend/src/features) groups the routes, handlers, data models, validation schemas, and services for one area. [app.ts](../packages/backend/src/app.ts) configures Express and global middleware. [app.routes.ts](../packages/backend/src/app.routes.ts) mounts feature routers at their URL prefixes and assigns their authentication middleware. [index.ts](../packages/backend/src/index.ts) starts the server and runs the seed functions. Database and environment setup live in [config](../packages/backend/src/config).

### Request Flow

```
1. Client Request
   ↓
2. CORS Middleware → Validate origin
   ↓
3. Cookie Parser → Extract cookies
   ↓
4. Route Handler → Match endpoint
   ↓
5. Authentication Middleware (if protected)
   ↓
6. Request Schema Validation (Zod)
   ↓
7. Controller → Handle HTTP logic
   ↓
8. Service Layer → Business logic
   ↓
9. Model Layer → Database operations
   ↓
10. Response → JSON or Error
```

### Error Handling

The shared [error handler](../packages/backend/src/middleware/errorHandler.ts) formats errors from route handlers and validation.

---

## 🎨 Frontend Architecture

### Feature folders

| Folder                                        | Purpose                                                  |
| --------------------------------------------- | -------------------------------------------------------- |
| [app](../packages/frontend/src/app)           | Routes, app shell, navigation, and platform checks       |
| [features](../packages/frontend/src/features) | Pages, components, hooks, and API calls for each feature |
| [ui](../packages/platform/web/src/ui)         | Reusable components, UI hooks, and the Chakra theme      |
| [lib/api](../packages/frontend/src/lib/api)   | Axios, React Query, and API errors                       |

See [Using `useSemanticColors`](SEMANTIC-COLORS.md) for how frontend components pick colors for light mode, dark mode, and windows.

### State Management Strategy

**Local State (useState):**

- UI state (modals, toggles)
- Form inputs
- Component-specific state

**Server State (React Query):**

- API data fetching
- Caching
- Background updates
- Optimistic updates

**Global State (Context API):**

- Theme preferences
- Window/navbar state
- App-wide settings

### Data Fetching Pattern

```jsx
// Using React Query
import { useQuery } from '@tanstack/react-query';
import { getUser } from '@/features/account/user.service';

export const UserProfile = () => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['user'],
    queryFn: getUser,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  if (isLoading) return <Spinner />;
  if (error) return <ErrorMessage />;

  return <div>{data.firstname}</div>;
};
```

---

## 🗄️ Database Design

### Collections Overview

```
MongoDB: muminbook
│
├── users                 # User accounts
├── sessions              # Active sessions
├── roles                 # User roles
├── user_roles            # User-role mappings
├── verification_codes    # Email/password verification
├── family_tree           # Family tree data
├── resources             # Uploaded resources
├── windows               # Study windows
├── suhuf                 # Suhuf pages
├── readings              # Reading progress
├── surahs                # Quran Surahs
└── juz                   # Quran Juz
```

### Key Models

**User Model:**

```typescript
{
  _id: ObjectId,
  email: string (unique, indexed),
  password: string (hashed),
  firstName: string,
  lastName: string,
  dateOfBirth: Date,
  gender: enum,
  verified: boolean,
  createdAt: Date,
  updatedAt: Date
}
```

**Session Model:**

```typescript
{
  _id: ObjectId,
  userId: ObjectId (ref: User),
  userAgent: string,
  expiredAt: Date,
  createdAt: Date
}
```

### Indexing Strategy

- `users.email` → Unique index for fast lookups
- `sessions.userId` → Index for session queries
- `sessions.expiredAt` → TTL index for auto-cleanup
- `verification_codes.expiredAt` → TTL index

---

## 🔐 Authentication Flow

### Registration & Login

```
┌─────────┐                 ┌─────────┐                ┌──────────┐
│ Client  │                 │  API    │                │ Database │
└────┬────┘                 └────┬────┘                └────┬─────┘
     │                           │                          │
     │ POST /auth/register       │                          │
     ├──────────────────────────>│                          │
     │                           │                          │
     │                           │ Hash password            │
     │                           │ (bcrypt)                 │
     │                           │                          │
     │                           │ Save user                │
     │                           ├─────────────────────────>│
     │                           │                          │
     │                           │ Create session           │
     │                           ├─────────────────────────>│
     │                           │                          │
     │                           │ Generate JWT tokens      │
     │                           │                          │
     │ Set cookies: accessToken, refreshToken               │
     │<──────────────────────────┤                          │
     │                           │                          │
```

### Authenticated Requests

```
┌─────────┐                 ┌─────────┐                ┌──────────┐
│ Client  │                 │  API    │                │ Database │
└────┬────┘                 └────┬────┘                └────┬─────┘
     │                           │                          │
     │ GET /user                 │                          │
     │ Cookie: accessToken       │                          │
     ├──────────────────────────>│                          │
     │                           │                          │
     │                           │ Verify JWT               │
     │                           │                          │
     │                           │ Query user by ID         │
     │                           ├─────────────────────────>│
     │                           │                          │
     │                           │ Return user data         │
     │                           │<─────────────────────────┤
     │                           │                          │
     │ User data                 │                          │
     │<──────────────────────────┤                          │
     │                           │                          │
```

---

## 🎯 Design Decisions

### Why Monorepo?

**Advantages:**

- Shared TypeScript types
- Atomic commits across frontend/backend
- Simplified dependency management
- Single source of truth

**Alternative Considered:**

- Separate repos (rejected: too much overhead for solo dev)

### Why NPM Workspaces?

**Advantages:**

- Built-in (no extra tools)
- Simple configuration
- Good IDE support

**Alternatives Considered:**

- Turborepo (rejected: overkill for current scale)
- PNPM workspaces (rejected: additional tool)

### Why MongoDB?

**Advantages:**

- Flexible schema for evolving features
- Easy to start (Atlas free tier)
- Good Node.js ecosystem (Mongoose)
- Suitable for document-heavy content (Quran, Hadith)

**Alternatives Considered:**

- PostgreSQL (rejected: overhead for simple app)
- Firebase (rejected: vendor lock-in)

### Why JWT?

**Advantages:**

- Stateless authentication
- No server-side session storage needed
- Works well with REST APIs

**Security Measures:**

- HTTP-only cookies (XSS protection)
- Short-lived access tokens (15min)
- Refresh token rotation
- Secure cookie flags in production

### Why React Query?

**Advantages:**

- Automatic caching
- Background refetching
- Optimistic updates
- Reduced boilerplate

**Alternatives Considered:**

- Redux (rejected: too much boilerplate)
- SWR (rejected: less feature-rich)

---

## 🔒 Security

### Implemented Measures

1. **Password Security**
   - Bcrypt hashing (10 rounds)
   - Min 8 characters, complexity requirements

2. **Authentication**
   - HTTP-only cookies (XSS protection)
   - Secure flag in production (HTTPS only)
   - SameSite=strict (CSRF protection)
   - Short token lifetimes

3. **Input Validation**
   - Zod schema validation on all inputs
   - SQL injection protection (Mongoose)
   - XSS protection (input sanitization)

4. **Rate Limiting**
   - 100 requests per 15min window
   - Per-IP limiting

5. **CORS**
   - Whitelist allowed origins
   - Credentials allowed only for trusted domains

### Future Enhancements

- [ ] 2FA (Two-factor authentication)
- [ ] Account lockout after failed attempts
- [ ] Security headers (Helmet.js)
- [ ] CSP (Content Security Policy)
- [ ] API key rotation
- [ ] Audit logging

---

## ⚡ Performance

### Backend Optimizations

- **Database Indexing:** Key fields indexed
- **Connection Pooling:** MongoDB connection pool
- **Caching Strategy:** (To be implemented)
- **Query Optimization:** Selective field projection

### Frontend Optimizations

- **Code Splitting:** React lazy loading
- **Tree Shaking:** Vite automatic optimization
- **Image Optimization:** (To be implemented)
- **Lazy Loading:** React Query infinite scroll
- **Memoization:** React.memo, useMemo

### Future Improvements

- [ ] Redis caching layer
- [ ] CDN for static assets
- [ ] Service Worker for offline support
- [ ] Database query optimization
- [ ] Gzip compression
- [ ] Image compression pipeline

---

## 📚 References

- [Express Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)
- [React Best Practices](https://react.dev/learn)
- [MongoDB Schema Design](https://www.mongodb.com/docs/manual/core/data-modeling-introduction/)
- [JWT Best Practices](https://datatracker.ietf.org/doc/html/rfc8725)

---

_Last updated: December 8, 2025_
