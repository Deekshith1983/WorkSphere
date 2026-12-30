# WorkSphere Admin Web — Layout & Navigation (Phase 4, Step 3)

> **Date:** 2026-12-30  
> **Location:** `web/src/layouts/`, `web/src/config/navigation.ts`, `web/src/app/router.tsx`

## 1. Layout Shell (`AdminLayout.tsx`)
- **Sidebar** (`#172B4D` primary ink):
  - Grouped navigation (`Overview`, `Workforce`, `Operations`, `Communication`, `System`).
  - Expandable/collapsible on desktop (`256px` ↔ `76px`) with `Tooltip` labels when collapsed.
  - Slide-over drawer with backdrop on tablet/mobile (`<= 1024px`), closing on route change or `Escape`.
- **Top Navigation Bar:**
  - Mobile menu button (`<= 1024px`), current page context title.
  - Notification bell button with unread dot (placeholder until notification step).
  - Admin avatar, name, role, and dropdown menu (`Profile`, `Settings`, `Design System`, `Log out` placeholder).
- **Main Content Area:** Centered container (`max-width: 1360px`) rendering `<Outlet />`.

## 2. Routes (`router.tsx`)
| Route | Label | Purpose |
|---|---|---|
| `/` | Redirect | Redirects to `/dashboard` |
| `/dashboard` | Dashboard | Workforce operations overview |
| `/employees` | Employees | Employee management |
| `/tasks` | Tasks | Task creation and assignment |
| `/task-reviews` | Task Reviews | Submitted tasks and rejection requests |
| `/attendance` | Attendance | Employee attendance records |
| `/issues` | Issues | Reported and assigned issues |
| `/announcements` | Announcements | Company-wide and targeted announcements |
| `/reports` | Reports | Operational analytics and reports |
| `/settings` | Settings | Admin and application settings |
| `/design-system` | Design System | Step 2 reusable component showcase |
| `*` | 404 | Dedicated `NotFoundPage` |

## 3. Reusable Page Header
- `src/components/navigation/PageHeader.tsx`: Breadcrumbs, page title, short description, and optional `actions` slot for module CTAs (`Add Employee`, `Create Task`, etc.).
- `src/components/navigation/ModulePlaceholderPage.tsx`: Temporary placeholder wrapper for upcoming feature pages.

## 4. Verification
- Verified with `npm run lint` and `npm run build` (`tsc -b && vite build`).
