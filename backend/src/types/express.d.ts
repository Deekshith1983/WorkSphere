import type { SafeUser } from "../utils/auth";

declare global {
  namespace Express {
    interface Request {
      user?: SafeUser;
      tokenJti?: string;
    }
  }
}

export {};
