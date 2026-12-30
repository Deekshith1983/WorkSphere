# WorkSphere Admin Web — Design System & Component Library (Phase 4, Step 2)

> **Date:** 2026-12-30  
> **Location:** `web/src/styles/` and `web/src/components/`

## 1. Design Tokens (`src/styles/tokens.css`)
- **Brand palette:** Primary `#172B4D`, Secondary `#315B91`, Accent `#18A999`, Background `#F5F7FA`, Surface `#FFFFFF`, Primary Text `#172033`, Secondary Text `#697586`, Success `#16865C`, Warning `#D99024`, Error `#D94F4F`, Border `#E3E8EF`.
- **Additional tokens:** Typography scale (`12px`–`28px`), spacing (`4px`–`48px`), border radius (`4px`–`9999px`), borders, shadows, transitions, z-index layering (`1`–`80`), and responsive breakpoint references (`768px`, `1024px`, `1280px`).

## 2. Shared Component Groups (`src/components/`)
| Group | File(s) | Components |
|---|---|---|
| `ui/` | `Button.tsx`, `Card.tsx`, `Badge.tsx`, `Avatar.tsx`, `Tabs.tsx`, `Tooltip.tsx` | `Button` (`primary`/`secondary`/`outline`/`ghost`/`destructive`), `Card`, `StatCard`, `InfoCard`, `Badge`, `StatusBadge`, `DerivedOverdueBadge`, `RejectionBadge`, `PriorityBadge`, `Avatar`, `Tabs`, `Tooltip` |
| `forms/` | `FormField.tsx`, `FormControls.tsx` | `FormField`, `TextInput`, `PasswordInput`, `SearchInput`, `Textarea`, `Select`, `DatePicker`, `DateRangePicker`, `Checkbox`, `Radio`, `Switch`, `FilterBar` |
| `table/` | `DataTable.tsx`, `Pagination.tsx` | `DataTable` (sorting, alignment, row selection, actions, loading/empty/error states, responsive scroll), `Pagination` |
| `feedback/` | `Feedback.tsx`, `Modal.tsx`, `Menu.tsx` | `Alert`, `Skeleton`, `EmptyState`, `ErrorState`, `Modal`, `ConfirmDialog`, `DropdownMenu`, `Popover` (+ `react-hot-toast` via `AppProviders`) |
| `navigation/` | `Breadcrumbs.tsx` | `Breadcrumbs` |

## 3. Lifecycle Rules Preserved
- **Overdue** is rendered via `DerivedOverdueBadge` alongside the real task status — never as a replacement stored status.
- **Rejection requests** are rendered via `RejectionBadge` separately from the task lifecycle.
- Form controls use `forwardRef` and ARIA attributes (`aria-invalid`, `aria-describedby`) for React Hook Form & Zod integration.

## 4. Verification
- Live component showcase mounted at `/` (`src/app/FoundationPage.tsx`).
- Verified with `npm run lint` and `npm run build` (`tsc -b && vite build`).
