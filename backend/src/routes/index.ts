import { Router } from "express";

import healthRoutes from "./health.routes";
import createPlaceholderRouter from "./placeholder";

const apiRouter = Router();

apiRouter.use("/health", healthRoutes);
apiRouter.use("/auth", createPlaceholderRouter("Auth"));
apiRouter.use("/employees", createPlaceholderRouter("Employees"));
apiRouter.use("/tasks", createPlaceholderRouter("Tasks"));
apiRouter.use("/attendance", createPlaceholderRouter("Attendance"));
apiRouter.use("/issues", createPlaceholderRouter("Issues"));
apiRouter.use("/notifications", createPlaceholderRouter("Notifications"));
apiRouter.use("/settings", createPlaceholderRouter("Settings"));
apiRouter.use("/reports", createPlaceholderRouter("Reports"));
apiRouter.use("/files", createPlaceholderRouter("Files"));

export default apiRouter;
