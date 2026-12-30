const TOKEN_KEY = "worksphere_admin_token";

let memoryToken: string | null = null;

function safeRead(storage: Storage): string | null {
  try {
    return storage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function safeWrite(storage: Storage, value: string): void {
  try {
    storage.setItem(TOKEN_KEY, value);
  } catch {
    // Fallback to in-memory token only
  }
}

function safeRemove(storage: Storage): void {
  try {
    storage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

export const tokenStorage = {
  get(): string | null {
    if (memoryToken) return memoryToken;
    const fromSession = safeRead(window.sessionStorage);
    if (fromSession) {
      memoryToken = fromSession;
      return fromSession;
    }
    const fromLocal = safeRead(window.localStorage);
    if (fromLocal) {
      memoryToken = fromLocal;
      return fromLocal;
    }
    return null;
  },

  set(token: string, rememberMe: boolean): void {
    memoryToken = token;
    if (rememberMe) {
      safeRemove(window.sessionStorage);
      safeWrite(window.localStorage, token);
    } else {
      safeRemove(window.localStorage);
      safeWrite(window.sessionStorage, token);
    }
  },

  clear(): void {
    memoryToken = null;
    safeRemove(window.sessionStorage);
    safeRemove(window.localStorage);
  },
};
