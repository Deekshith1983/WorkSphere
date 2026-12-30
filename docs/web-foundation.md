# WorkSphere Admin Web Dashboard — Foundation (Phase 4, Step 1)

> **Date:** 2026-12-30  
> **Stack:** React 19 + Vite 8 + TypeScript 6 (strict) + React Router 7 + TanStack Query + Zustand + Axios + CSS Modules + React Hook Form + Zod + Recharts + Lucide React + `date-fns` + `react-hot-toast`

## 1. Environment Configuration
- `web/.env` & `web/.env.example`: development config (`VITE_API_BASE_URL=http://localhost:5000/api/v1`, `VITE_APP_ENV=development`).
- `web/.env.production.example`: production template (`VITE_API_BASE_URL=https://api.worksphere.example.com/api/v1`).
- `web/src/config/env.ts`: typed runtime accessor. Never place secrets or JWT keys in `VITE_*` variables.
- Backend CORS in `backend/.env` already includes `http://localhost:5173`. (Update `WEB_APP_URL` in `backend/.env` from `5000` to `http://localhost:5173` when wiring Admin email password-reset links.)

## 2. Folder Structure (`web/src/`)
```text
src/
├── app/            # App.tsx, AppProviders.tsx, AppErrorBoundary.tsx, router.tsx, FoundationPage
├── assets/         # Static assets
├── components/     # Shared UI components
├── config/         # env.ts
├── features/       # Feature-based modules (each with pages/components/services/hooks/types/schemas)
│   ├── auth/
│   ├── dashboard/
│   ├── employees/
│   ├── tasks/
│   ├── attendance/
│   ├── issues/
│   ├── announcements/
│   ├── notifications/
│   ├── reports/
│   └── settings/
├── hooks/          # Shared hooks
├── layouts/        # Shared layouts (Admin shell, Auth layout)
├── services/       # queryClient.ts (and centralized apiClient in the next step)
├── store/          # Shared Zustand stores
├── styles/         # tokens.css, global.css
├── types/          # api.ts
├── utils/          # Shared helpers
└── main.tsx        # React entry point
```

## 3. Coding Conventions
- Functional React components with TypeScript interfaces.
- `PascalCase` for component files; `camelCase` for utilities/services/hooks.
- CSS Modules (`*.module.css`) for component styling, referencing tokens in `src/styles/tokens.css`.
- Feature code stays inside its `src/features/<name>/` folder; avoid unnecessary barrel files and circular imports.
- `"strict": true` enabled in `tsconfig.app.json`; ESLint configured in `eslint.config.js`.

## 4. Development Commands
```bash
cd web
npm run dev      # Start Vite dev server (http://localhost:5173)
npm run lint     # ESLint checks
npm run build    # TypeScript check (tsc -b) + production Vite build
npm run preview  # Preview production build
```
