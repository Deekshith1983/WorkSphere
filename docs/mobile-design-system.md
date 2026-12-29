# Mobile Design System

## 1. Visual Direction

WorkSphere Mobile uses a clean, modern, high-contrast workforce-management aesthetic grounded in the `style-referance/` brand palette:
- Deep navy **`ink`** (`#13233F`) for authority, headings, and signature hero cards.
- Rich **`teal`** (`#0F766E`) for primary actions and active states, paired with soft **`mint`** (`#CCFBF1`).
- Warm off-white **`canvas`** (`#F6F5F1`) and crisp **`surface`** (`#FFFFFF`) cards with subtle `1px` hairline borders (`#E3E1DA`).
- Purposeful `react-native-reanimated` spring press feedback on interactive buttons and cards.

---

## 2. Centralized Theme (`mobile/src/theme/`)

| File | Responsibility |
|---|---|
| `colors.ts` | Brand, neutral surface, text, disabled, overlay, and semantic status palettes |
| `typography.ts` | Type scale (`display`, `h1`, `h2`, `title`, `subtitle`, `body`, `bodySm`, `label`, `caption`) + font weights |
| `spacing.ts` | 4pt spacing scale (`xs`–`4xl`), border `radius` (`input`, `button`, `card`, `sheet`, `full`), and component `sizes` (`touchTarget: 48`, `buttonHeight: 50`, `inputHeight: 50`, avatars, header, tab bar) |
| `shadows.ts` | Cross-platform elevation styles (`none`, `card`, `hero`, `floating`) |
| `index.ts` | Unified `theme` export plus direct named exports |

Feature screens import tokens from `src/theme` instead of hardcoding colors, spacing, radii, or font sizes.

---

## 3. Reusable UI Components (`mobile/src/components/`)

All components are exported from `src/components/index.ts`.

| Component | Purpose & Key Props |
|---|---|
| `AppText` | Variant-driven typography (`variant`, `color`, `align`, `weight`, `tabularNums`) |
| `AppButton` | `primary`, `secondary`, `outline`, `ghost`, `danger`; `md`/`sm`; `loading`, `disabled`, `leftIcon`/`rightIcon`, Reanimated spring press |
| `AppInput` | `label`, `error`, `helperText`, focus ring, `isPassword` visibility toggle, `leftIcon`/`rightIcon`, read-only styling |
| `AppCard` | `elevated`, `outlined`, `muted`, `hero` (dark `ink`), optional left `accentColor` bar, optional spring-animated `onPress` |
| `StatusBadge` | Pill badge with matching status dot for all Task, Issue, Attendance, and punctuality statuses (`assigned`, `accepted`, `rejected`, `in_progress`, `submitted`, `approved`, `overdue`, `reported`, `completed`, `resolved`, `closed`, `Present`, `Incomplete`, `Absent`, `Upcoming`, `late`, `in_time`) |
| `PriorityBadge` | Pill badge for `High`, `Medium`, and `Low` task priorities |
| `AppHeader` | Clean screen header with optional back button, subtitle, title, and `rightAction` slot |
| `LoadingIndicator` | Inline or `fullScreen` spinner with optional message |
| `EmptyState` | Mint icon badge, title, message, and optional action button |
| `ErrorState` | Danger icon badge, error message, and optional retry button |

---

## 4. Accessibility & Consistency

- Touch targets respect `48px`–`50px` minimums on buttons and inputs.
- Buttons expose `accessibilityRole="button"`, `accessibilityLabel`, and `accessibilityState` (`disabled`, `busy`).
- Badges expose text roles and descriptive labels (`Status: ...`, `Priority: ...`).
- `ErrorState` uses `accessibilityRole="alert"`, and `LoadingIndicator` uses `accessibilityRole="progressbar"`.
- Numeric times, distances, and counts can pass `tabularNums` to `AppText` to prevent layout jitter.

## Related Documents

- [Mobile Application Architecture](./mobile-architecture.md)
