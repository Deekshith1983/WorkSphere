import { useEffect } from "react";
import { RouterProvider } from "react-router-dom";

import { useAuthStore } from "../features/auth/store/authStore";
import { AppProviders } from "./AppProviders";
import { router } from "./router";

export function App() {
  const initializeSession = useAuthStore((s) => s.initializeSession);

  useEffect(() => {
    void initializeSession();
  }, [initializeSession]);

  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  );
}
