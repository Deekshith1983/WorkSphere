import { Router } from "express";

import announcementRoutes from "./announcement.routes";
import attendanceRoutes from "./attendance.routes";
import authRoutes from "./auth.routes";
import dashboardRoutes from "./dashboard.routes";
import employeeRoutes from "./employee.routes";
import fileRoutes from "./file.routes";
import healthRoutes from "./health.routes";
import issueRoutes from "./issue.routes";
import notificationRoutes from "./notification.routes";
import createPlaceholderRouter from "./placeholder";
import reportRoutes from "./report.routes";
import taskRoutes from "./task.routes";

const apiRouter = Router();

apiRouter.use("/health", healthRoutes);
apiRouter.use("/auth", authRoutes);
apiRouter.use("/employees", employeeRoutes);
apiRouter.use("/tasks", taskRoutes);
apiRouter.use("/attendance", attendanceRoutes);
apiRouter.use("/issues", issueRoutes);
apiRouter.use("/notifications", notificationRoutes);
apiRouter.use("/announcements", announcementRoutes);
apiRouter.use("/settings", createPlaceholderRouter("Settings"));
apiRouter.use("/dashboard", dashboardRoutes);
apiRouter.use("/reports", reportRoutes);
apiRouter.use("/files", fileRoutes);

export default apiRouter;
