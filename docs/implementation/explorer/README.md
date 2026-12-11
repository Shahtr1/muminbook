# Explorer implementation plan

Explorer is a private npm workspace. Muminbook hosts its catalog and file-management routes. Suhuf owns its My Files sidebar and shares the file tree and files API with Explorer.

[Testing and CI plan](TESTING.md) · [Suhuf implementation plan](../suhuf/README.md)

## What Explorer owns

Explorer presents the book catalog, file and folder navigation, and resource actions. The host supplies the catalog, data access, and an open-item handler. In Suhuf, opening a book or file sends it to a workspace pane. On another Muminbook screen, the host can choose a different destination.

| Owner                 | Responsibility                                                                                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Explorer**          | Browse books, folders, and files. Present create, rename, move, copy, pin, recent items, Trash, restore, and delete where supported. Report which item the user wants to open. |
| **Host app**          | Provide API access, the query cache, theming, routes, and authentication. Decide where an open request goes.                                                                   |
| **Reading and Suhuf** | Render books and notes. Own reading position, pane state, linked bottom tabs, and passage connections.                                                                         |
| **Backend**           | Keep the resource API, database operations, ownership checks, name and conflict rules, and Trash semantics.                                                                    |

Explorer uses the shared reading UI, the host's React Query provider, and a host-supplied route prefix. Its UI and server routes have separate package entry points. [Book catalog](../../../packages/explorer/src/pages/BookCatalog.tsx) · [Explorer sidebar](../../../packages/explorer/src/components/ExplorerSidebar.tsx) · [Move hook](../../../packages/explorer/src/hooks/useMoveResource.ts) · [Resource routes](../../../packages/explorer/server/routes/resource.route.ts)

## Delivery order

### 1. Measure test performance in CI

- [ ] Compare Explorer runtime and overall PR test time before and after the CI change. [Testing and CI plan](TESTING.md)

### 2. Move targeted cases to faster tests and isolate browser runs

- [ ] Check existing backend and frontend tests for coverage before moving a browser case. Keep browser coverage for complete user flows and put detailed resource rules in service or API tests.
- [ ] Give concurrent runs independent writable data before increasing Playwright workers or sharding. Verify the serial and parallel runs against the full Explorer suite. [Testing and CI plan](TESTING.md)

### 3. Define Explorer's interface inside the frontend

- [ ] Give Explorer an open-item callback that reports whether the item is a book, file, or folder and provides its stable ID. Keep folder navigation in Explorer and hand book and file opening to the host.
- [ ] Have the host supply catalog data or a book renderer through Reading's public interface. Keep its current book covers and existing behavior.
- [ ] Pass resource operations and app dependencies through the host integration. Reuse the existing resource services and query cache so the dashboard, Explorer, and Suhuf continue to see updates consistently.
- [ ] Verify browsing and opening on the normal Muminbook routes. Verify that a mocked host can render Explorer, open an item, and exercise a mutation without booting the app.

### 4. Use the interface in Suhuf

- [ ] Open a book and an Explorer file through the same callback. Verify that Suhuf opens each document in the intended pane and can restore it when the workspace reopens.
- [ ] Keep study behavior in the workspace. Selecting a file from Explorer can open Monaco, and selecting a linked note inside Monaco can then drive Suhuf's bottom book tabs. [Suhuf workspace design](../suhuf/WORKSPACE.md)

### 5. Extract the private Explorer workspace

- [x] Create `packages/explorer` as private `@muminbook/explorer` with its UI, assets, server routes, and tests. Muminbook owns URL registration, authentication, and deployment.
- [ ] Give the package separate type, component, and contract checks. Keep browser flows that require routing, sign-in, and MongoDB in the app-level E2E suite.
- [x] Import Explorer's public entry points from Muminbook and enforce the package boundary in CI. Suhuf uses the shared file tree through the web workspace.
