import { appRoutes, isRoleAllowed } from "../config/routes";
import { approvalTasks } from "../data/fixtures/approvals";
import { dashboardMetrics, timelineEvents } from "../data/fixtures/dashboard";
import type { DemoRole } from "../types/domain";

export const mockService = {
  getDashboardMetrics(role: DemoRole) {
    return dashboardMetrics[role];
  },

  getRecentActivity(role: DemoRole) {
    return timelineEvents.filter((event) => event.visibleTo.includes(role));
  },

  getApprovalTasks(role: DemoRole) {
    return approvalTasks.filter((task) => task.visibleTo.includes(role));
  },

  getCommandTargets(role: DemoRole) {
    return appRoutes.filter((route) => !route.path.includes(":") && isRoleAllowed(route, role));
  },
};
