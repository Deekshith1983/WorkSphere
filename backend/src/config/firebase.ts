import fs from "fs";
import path from "path";

import admin from "firebase-admin";

import { env } from "./env";

let initialized = false;
let available = false;

/**
 * Lazily initializes Firebase Admin SDK using server-side credentials only.
 * If credentials are not configured, push delivery degrades gracefully while
 * in-app SQLite notifications continue to function normally.
 */
export function getFirebaseMessaging(): admin.messaging.Messaging | null {
  if (!initialized) {
    initialized = true;
    try {
      let serviceAccount: admin.ServiceAccount | null = null;

      if (env.FIREBASE_SERVICE_ACCOUNT_JSON) {
        serviceAccount = JSON.parse(
          env.FIREBASE_SERVICE_ACCOUNT_JSON
        ) as admin.ServiceAccount;
      } else if (env.FIREBASE_SERVICE_ACCOUNT_PATH) {
        const resolved = path.resolve(env.FIREBASE_SERVICE_ACCOUNT_PATH);
        if (fs.existsSync(resolved)) {
          const raw = fs.readFileSync(resolved, "utf-8");
          serviceAccount = JSON.parse(raw) as admin.ServiceAccount;
        } else {
          console.warn(
            `Firebase service account file not found at ${resolved}. Push notifications disabled.`
          );
        }
      }

      if (serviceAccount) {
        if (admin.apps.length === 0) {
          admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
          });
        }
        available = true;
      } else if (admin.apps.length > 0) {
        available = true;
      }
    } catch (error) {
      console.error("Failed to initialize Firebase Admin SDK:", error);
      available = false;
    }
  }

  return available ? admin.messaging() : null;
}

export function isFirebaseAvailable(): boolean {
  return getFirebaseMessaging() !== null;
}
