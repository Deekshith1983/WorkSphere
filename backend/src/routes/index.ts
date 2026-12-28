import { Router } from "express";

import authRoutes from "./auth.routes";
import employeeRoutes from "./employee.routes";
import fileRoutes from "./file.routes";
import healthRoutes from "./health.routes";
import notificationRoutes from "./notification.routes";
import createPlaceholderRouter from "./placeholder";
import taskRoutes from "./task.routes";

const apiRouter = Router();

apiRouter.use("/health", healthRoutes);
apiRouter.use("/auth", authRoutes);
apiRouter.use("/employees", employeeRoutes);
apiRouter.use("/tasks", taskRoutes);
apiRouter.use("/attendance", createPlaceholderRouter("Attendance"));
apiRouter.use("/issues", createPlaceholderRouter("Issues"));
apiRouter.use("/notifications", notificationRoutes);
apiRouter.use("/settings", createPlaceholderRouter("Settings"));
apiRouter.use("/reports", createPlaceholderRouter("Reports"));
apiRouter.use("/files", fileRoutes);

export default apiRouter;
