# WorkSphere

Workforce and field operations management platform.

Employees manage tasks, attendance, and field issues from a React Native mobile app, while management coordinates operations, reviews work, and tracks reports from a React web console.

## Tech Stack

| Layer | Technology |
|---|---|
| Mobile | React Native, Expo (development build), TypeScript |
| Web | React, Vite, TypeScript |
| Backend | Node.js, Express.js, TypeScript, SQLite (`better-sqlite3`), JWT |
| Notifications | Firebase Cloud Messaging (`firebase-admin`) |
| File storage | Local server directory via Multer (relative paths stored in DB) |
| Libraries | Axios, Zustand, React Navigation, React Router, React Hook Form, Zod, `bcrypt`, `jsonwebtoken` |
| Device features | `expo-camera`, `expo-location`, `expo-image-picker`, `expo-secure-store` |
| Scheduled jobs | `node-cron` (attendance reminders) |

## Roles

- **Admin / Manager (Web):** Manages employees, device resets, office settings, tasks, attendance, issues, announcements, and reports.
- **Employee (Mobile):** Handles own tasks, daily attendance, issue reporting, notifications, and profile.

There is no self-registration. Employee accounts are created with a temporary password, and the initial admin account is created via a backend seed/CLI script.

## Core Features

- **Accounts:** Role-based JWT login, single-device binding per employee, profile management, and password changes.
- **Tasks:** Assignment with priority, dates, and location; accept/reject workflow; progress notes and photo proof; review, change requests, reassignment, and overdue tracking.
- **Attendance:** Daily check-in and check-out with live in-app selfie, GPS geofence verification (active task site or office), working hours, late status, and day-wise tracking.
- **Issues:** Field issue reporting with photos and location, department assignment, conversion to tasks, and auto-resolution when the linked task is approved.
- **Communication & Reporting:** Push notifications, announcements, operations dashboard, and date-filtered reports.

## Project Structure

```text
WorkSphere/
├── backend/   # Node.js, Express, TypeScript, SQLite API and SQL migrations
├── mobile/    # Expo / React Native employee app
└── web/       # React / Vite admin console
```

## Notes

- Requires an active internet connection (no offline support).
- Uploaded files are stored locally outside public static folders and served through permission-checked API routes.
