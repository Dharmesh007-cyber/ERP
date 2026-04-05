import { shallow } from "zustand/shallow";
import { createWithEqualityFn } from "zustand/traditional";
import { persist } from "zustand/middleware";

import {
  seedAdminUsers,
  seedApprovalRules,
  seedHealthLogs,
  seedIntegrationServices,
  seedSystemHealthMetrics,
} from "../data/fixtures/admin";
import type {
  AdminUser,
  ApprovalRuleConfig,
  ApprovalRuleModule,
  DemoRole,
  HealthLogEntry,
  IntegrationService,
  IntegrationStatus,
  SystemHealthMetric,
} from "../types/domain";

const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
const nowString = () => new Date().toISOString().slice(0, 16).replace("T", " ");
const visibilityKey = (role: DemoRole, path: string) => `${role}::${path}`;

function cycleIntegrationStatus(status: IntegrationStatus): IntegrationStatus {
  if (status === "Connected") {
    return "Degraded";
  }
  if (status === "Degraded") {
    return "Disconnected";
  }
  return "Connected";
}

interface CreateAdminUserInput {
  name: string;
  email: string;
  role: DemoRole;
}

interface CreateApprovalRuleInput {
  rule: string;
  appliesTo: ApprovalRuleModule;
  conditions: string;
  approvers: DemoRole[];
  helperText: string;
}

interface AdminStoreState {
  adminUsers: AdminUser[];
  approvalRules: ApprovalRuleConfig[];
  integrations: IntegrationService[];
  healthMetrics: SystemHealthMetric[];
  healthLogs: HealthLogEntry[];
  routeVisibilityOverrides: Record<string, boolean>;
  createAdminUser: (input: CreateAdminUserInput) => void;
  updateAdminUser: (userId: string, patch: Partial<AdminUser>) => void;
  toggleUserStatus: (userId: string) => void;
  addApprovalRule: (input: CreateApprovalRuleInput, actorId: string) => void;
  updateApprovalRule: (ruleId: string, patch: Partial<ApprovalRuleConfig>, actorId: string) => void;
  toggleApprovalRule: (ruleId: string, actorId: string) => void;
  toggleIntegration: (integrationId: string, actorId: string) => void;
  setRouteVisibility: (role: DemoRole, path: string, visible: boolean) => void;
  clearRouteVisibility: (role: DemoRole, path: string) => void;
  isRouteVisible: (role: DemoRole, path: string, defaultVisible: boolean) => boolean;
  getActiveRuleForModule: (module: ApprovalRuleModule) => ApprovalRuleConfig | undefined;
}

export const useAdminStore = createWithEqualityFn<AdminStoreState>()(
  persist(
    (set, get) => ({
      adminUsers: seedAdminUsers,
      approvalRules: seedApprovalRules,
      integrations: seedIntegrationServices,
      healthMetrics: seedSystemHealthMetrics,
      healthLogs: seedHealthLogs,
      routeVisibilityOverrides: {},
      createAdminUser: (input) => {
        const user: AdminUser = {
          id: makeId("usr"),
          name: input.name.trim(),
          email: input.email.trim(),
          role: input.role,
          status: "Active",
          lastLogin: nowString(),
        };
        set((state) => ({ adminUsers: [user, ...state.adminUsers] }));
      },
      updateAdminUser: (userId, patch) => {
        set((state) => ({
          adminUsers: state.adminUsers.map((user) => (user.id === userId ? { ...user, ...patch } : user)),
        }));
      },
      toggleUserStatus: (userId) => {
        set((state) => ({
          adminUsers: state.adminUsers.map((user) =>
            user.id === userId ? { ...user, status: user.status === "Active" ? "Inactive" : "Active" } : user,
          ),
        }));
      },
      addApprovalRule: (input, actorId) => {
        const rule: ApprovalRuleConfig = {
          id: makeId("apr"),
          rule: input.rule.trim(),
          appliesTo: input.appliesTo,
          conditions: input.conditions.trim(),
          approvers: input.approvers,
          status: "Active",
          helperText: input.helperText.trim(),
          updatedAt: nowString(),
          updatedBy: actorId,
        };
        set((state) => ({ approvalRules: [rule, ...state.approvalRules] }));
      },
      updateApprovalRule: (ruleId, patch, actorId) => {
        set((state) => ({
          approvalRules: state.approvalRules.map((rule) =>
            rule.id === ruleId ? { ...rule, ...patch, updatedAt: nowString(), updatedBy: actorId } : rule,
          ),
        }));
      },
      toggleApprovalRule: (ruleId, actorId) => {
        set((state) => ({
          approvalRules: state.approvalRules.map((rule) =>
            rule.id === ruleId
              ? {
                  ...rule,
                  status: rule.status === "Active" ? "Inactive" : "Active",
                  updatedAt: nowString(),
                  updatedBy: actorId,
                }
              : rule,
          ),
        }));
      },
      toggleIntegration: (integrationId, actorId) => {
        const integration = get().integrations.find((item) => item.id === integrationId);
        if (!integration) {
          return;
        }
        const nextStatus = cycleIntegrationStatus(integration.status);
        set((state) => ({
          integrations: state.integrations.map((item) =>
            item.id === integrationId ? { ...item, status: nextStatus, lastSync: nowString() } : item,
          ),
          healthLogs: [
            {
              id: makeId("hl"),
              service: integration.service,
              message: `Integration status changed to ${nextStatus}.`,
              status: nextStatus === "Connected" ? "Info" : nextStatus === "Degraded" ? "Warning" : "Critical",
              timestamp: nowString(),
            },
            ...state.healthLogs,
          ],
          healthMetrics: state.healthMetrics.map((metric) => {
            if (metric.id !== "health-security") {
              return metric;
            }
            return {
              ...metric,
              value: nextStatus === "Disconnected" ? "1 Open" : "0 Open",
              status: nextStatus === "Disconnected" ? "Critical" : "Healthy",
              note:
                nextStatus === "Disconnected"
                  ? `${integration.service} is disconnected and needs intervention.`
                  : "No unresolved critical alerts",
              updatedAt: nowString(),
            };
          }),
        }));

        const actor = get().adminUsers.find((user) => user.id === actorId);
        if (!actor) {
          return;
        }
        set((state) => ({
          adminUsers: state.adminUsers.map((user) =>
            user.id === actor.id ? { ...user, lastLogin: nowString() } : user,
          ),
        }));
      },
      setRouteVisibility: (role, path, visible) => {
        const key = visibilityKey(role, path);
        set((state) => ({
          routeVisibilityOverrides: {
            ...state.routeVisibilityOverrides,
            [key]: visible,
          },
        }));
      },
      clearRouteVisibility: (role, path) => {
        const key = visibilityKey(role, path);
        set((state) => {
          const next = { ...state.routeVisibilityOverrides };
          delete next[key];
          return { routeVisibilityOverrides: next };
        });
      },
      isRouteVisible: (role, path, defaultVisible) => {
        const override = get().routeVisibilityOverrides[visibilityKey(role, path)];
        return typeof override === "boolean" ? override : defaultVisible;
      },
      getActiveRuleForModule: (module) =>
        get().approvalRules.find((rule) => rule.appliesTo === module && rule.status === "Active"),
    }),
    {
      name: "erp-demo-admin-store",
    },
  ),
  shallow,
);


