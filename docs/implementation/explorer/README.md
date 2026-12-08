# Explorer implementation plan

Make Explorer reusable in Muminbook and the standalone Suhuf app. Improve test feedback first by changing how CI selects and runs Explorer tests. Extract the private npm workspace once both apps can use the same Explorer interface.

[Testing and CI plan](TESTING.md) · [Suhuf implementation plan](../suhuf/README.md)

## What Explorer owns

Explorer presents the book catalog, file and folder navigation, and resource actions. The host supplies the catalog, data access, and an open-item handler. In Suhuf, opening a book or file sends it to a workspace pane. On another Muminbook screen, the host can choose a different destination.

| Owner                 | Responsibility                                                                                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Explorer**          | Browse books, folders, and files. Present create, rename, move, copy, pin, recent items, Trash, restore, and delete where supported. Report which item the user wants to open. |
| **Host app**          | Provide API access, the query cache, theming, routes, and authentication. Decide where an open request goes.                                                                   |
| **Reading and Suhuf** | Render books and notes. Own reading position, pane state, linked bottom tabs, and passage connections.                                                                         |
| **Backend**           | Keep the resource API, database operations, ownership checks, name and conflict rules, and Trash semantics.                                                                    |

Today the Explorer list imports Reading's hooks and book component, its sidebar uses Reading layout configuration, and some mutations use the app's query client directly. Those are the first boundaries to address before extracting the package. [Explorer list](../../../packages/frontend/src/features/explorer/pages/ExplorerList.tsx) · [Explorer sidebar](../../../packages/frontend/src/features/explorer/components/ExplorerSidebar.tsx) · [Move hook](../../../packages/frontend/src/features/explorer/hooks/useMoveResource.ts) · [Resource routes](../../../packages/backend/src/features/explorer/resource.route.ts)

## Delivery order

### 1. Give Explorer its own test command and CI job

- [ ] Add a dedicated Explorer Playwright command and a small PR smoke suite. Select the Explorer job from production code and test changes, including shared dependencies.
- [ ] Record Explorer and overall PR test time before and after. Verify the selection against representative changes before replacing the current full PR run. Keep the full suite on pushes to `main` and `develop`.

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

- [ ] Create `packages/explorer` as private `@muminbook/explorer` once Muminbook and standalone Suhuf can use the same interface. Export the reusable UI and the types needed by the hosts. Keep app-specific route components and backend resource code in their current app workspaces.
- [ ] Give the package separate type, component, and contract checks. Keep browser flows that require routing, sign-in, and MongoDB in the app-level E2E suite.
- [ ] Use imports through the package's public entry point in both apps. Verify clean workspace install and build, the web and Capacitor builds, and the Explorer and Suhuf smoke flows.

**First PR** covers test commands, change detection, and a baseline for CI timing. The package can follow independently once there is a second consumer.
