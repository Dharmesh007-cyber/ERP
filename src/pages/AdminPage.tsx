import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Check,
  DollarSign,
  Mail,
  Minus,
  PenLine,
  Power,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Shield,
  UserPlus,
  X,
  type LucideIcon,
} from "lucide-react";

import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { EmptyState } from "../components/shared/EmptyState";
import { FilterBar } from "../components/shared/FilterBar";
import { PageHeader } from "../components/shared/PageHeader";
import { SlidePanel } from "../components/shared/SlidePanel";
import { StatusBadge } from "../components/shared/StatusBadge";
import { SummaryPanel } from "../components/shared/SummaryPanel";
import { allRoles, roleMeta } from "../config/roles";
import { useAdminStore } from "../store/admin-store";
import { useDemoStore } from "../store/demo-store";
import type {
  AdminUser,
  ApprovalRuleConfig,
  ApprovalRuleModule,
  DemoRole,
  HealthLogEntry,
  IntegrationService,
  SystemHealthMetric,
} from "../types/domain";

type AdminTab = "users" | "permissions" | "rules" | "integrations" | "health" | "forex" | "smtp" | "shipping";
type ShippingProvider = "fedex" | "dhl" | "maersk";

interface ShippingProviderConfig {
  baseUrl: string;
  accountId: string;
  apiKey: string;
  enabled: boolean;
}

const shippingProviderLabels: Record<ShippingProvider, string> = {
  fedex: "FedEx",
  dhl: "DHL",
  maersk: "Maersk",
};

const adminTabs: { id: AdminTab; label: string }[] = [
  { id: "users", label: "Users & Roles" },
  { id: "permissions", label: "Role Permissions" },
  { id: "rules", label: "Approval Rules" },
  { id: "integrations", label: "Integrations" },
  { id: "health", label: "System Health" },
  { id: "forex", label: "Forex" },
  { id: "smtp", label: "SMTP Configuration" },
  { id: "shipping", label: "Shipping APIs" },
];

const permissionCapabilities = [
  { id: "view", label: "View" },
  { id: "create", label: "Create" },
  { id: "edit", label: "Edit" },
  { id: "approve", label: "Approve" },
  { id: "export", label: "Export" },
] as const;

const permissionModules = [
  { id: "crm", label: "CRM & Customers", domain: "Sales" },
  { id: "quotes", label: "Quotations", domain: "Sales" },
  { id: "orders", label: "Orders", domain: "Sales" },
  { id: "payments", label: "Payments", domain: "Finance" },
  { id: "fulfilment", label: "Fulfilment", domain: "Operations" },
  { id: "shipping", label: "Shipping & Docs", domain: "Logistics" },
  { id: "reports", label: "Reports", domain: "Insights" },
  { id: "admin", label: "Administration", domain: "Platform" },
] as const;

type PermissionCapability = (typeof permissionCapabilities)[number]["id"];
type PermissionModuleId = (typeof permissionModules)[number]["id"];
type PermissionOverride = "inherit" | "allow" | "deny";
type PermissionPreset = Record<PermissionModuleId, Record<PermissionCapability, boolean>>;

const permissions = (
  view: boolean,
  create: boolean,
  edit: boolean,
  approve: boolean,
  exportPermission: boolean,
) => ({
  view,
  create,
  edit,
  approve,
  export: exportPermission,
});

const rolePermissionPresets: Record<DemoRole, PermissionPreset> = {
  sales_manager: {
    crm: permissions(true, true, true, false, true),
    quotes: permissions(true, true, true, false, true),
    orders: permissions(true, true, true, false, true),
    payments: permissions(true, false, false, false, false),
    fulfilment: permissions(true, false, false, false, false),
    shipping: permissions(true, false, false, false, false),
    reports: permissions(true, false, false, false, true),
    admin: permissions(false, false, false, false, false),
  },
  sales_head: {
    crm: permissions(true, true, true, true, true),
    quotes: permissions(true, true, true, true, true),
    orders: permissions(true, true, true, true, true),
    payments: permissions(true, false, false, true, false),
    fulfilment: permissions(true, false, false, false, false),
    shipping: permissions(true, false, false, false, false),
    reports: permissions(true, false, false, false, true),
    admin: permissions(false, false, false, false, false),
  },
  finance_team: {
    crm: permissions(true, false, false, false, false),
    quotes: permissions(true, false, false, true, true),
    orders: permissions(true, false, false, true, true),
    payments: permissions(true, true, true, true, true),
    fulfilment: permissions(true, false, false, false, false),
    shipping: permissions(true, false, false, false, false),
    reports: permissions(true, false, false, false, true),
    admin: permissions(true, false, false, false, false),
  },
  logistics_team: {
    crm: permissions(true, false, false, false, false),
    quotes: permissions(true, false, false, false, false),
    orders: permissions(true, false, true, false, false),
    payments: permissions(false, false, false, false, false),
    fulfilment: permissions(true, true, true, false, false),
    shipping: permissions(true, true, true, false, true),
    reports: permissions(true, false, false, false, true),
    admin: permissions(false, false, false, false, false),
  },
  operations_team: {
    crm: permissions(true, false, false, false, false),
    quotes: permissions(true, false, false, false, false),
    orders: permissions(true, true, true, false, false),
    payments: permissions(false, false, false, false, false),
    fulfilment: permissions(true, true, true, true, false),
    shipping: permissions(true, true, true, false, true),
    reports: permissions(true, false, false, false, true),
    admin: permissions(false, false, false, false, false),
  },
  admin: {
    crm: permissions(true, true, true, true, true),
    quotes: permissions(true, true, true, true, true),
    orders: permissions(true, true, true, true, true),
    payments: permissions(true, true, true, true, true),
    fulfilment: permissions(true, true, true, true, true),
    shipping: permissions(true, true, true, true, true),
    reports: permissions(true, true, true, true, true),
    admin: permissions(true, true, true, true, true),
  },
};

const emptyRuleDraft = {
  rule: "",
  appliesTo: "Quotations" as ApprovalRuleModule,
  conditions: "",
  helperText: "",
  approvers: ["sales_head", "finance_team"] as DemoRole[],
};

const emptyUserDraft = {
  name: "",
  email: "",
  role: "sales_manager" as DemoRole,
};

const permissionKey = (role: DemoRole, moduleId: PermissionModuleId, capability: PermissionCapability) =>
  `${role}::${moduleId}::${capability}`;

function formatApprovers(approvers: DemoRole[]) {
  return approvers.map((role) => roleMeta[role].label).join(", ");
}

function actorForRole(currentRole: DemoRole, users: AdminUser[]) {
  return users.find((user) => user.role === currentRole)?.id ?? users.find((user) => user.role === "admin")?.id ?? users[0]?.id ?? "usr-admin-01";
}

export function AdminPage() {
  const currentRole = useDemoStore((state) => state.currentRole);
  const {
    adminUsers,
    approvalRules,
    integrations,
    healthMetrics,
    healthLogs,
    createAdminUser,
    updateAdminUser,
    toggleUserStatus,
    addApprovalRule,
    updateApprovalRule,
    toggleApprovalRule,
    toggleIntegration,
  } = useAdminStore((state) => ({
    adminUsers: state.adminUsers,
    approvalRules: state.approvalRules,
    integrations: state.integrations,
    healthMetrics: state.healthMetrics,
    healthLogs: state.healthLogs,
    createAdminUser: state.createAdminUser,
    updateAdminUser: state.updateAdminUser,
    toggleUserStatus: state.toggleUserStatus,
    addApprovalRule: state.addApprovalRule,
    updateApprovalRule: state.updateApprovalRule,
    toggleApprovalRule: state.toggleApprovalRule,
    toggleIntegration: state.toggleIntegration,
  }));

  const actorId = actorForRole(currentRole, adminUsers);

  const [activeTab, setActiveTab] = useState<AdminTab>("users");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(true);

  const [userRoleFilter, setUserRoleFilter] = useState("all");
  const [userStatusFilter, setUserStatusFilter] = useState("all");
  const [matrixRole, setMatrixRole] = useState<DemoRole>("sales_manager");
  const [permissionOverrides, setPermissionOverrides] = useState<Record<string, PermissionOverride>>({});

  const [ruleModuleFilter, setRuleModuleFilter] = useState("all");
  const [ruleStatusFilter, setRuleStatusFilter] = useState("all");

  const [integrationStatusFilter, setIntegrationStatusFilter] = useState("all");
  const [integrationEnvFilter, setIntegrationEnvFilter] = useState("all");

  const [healthStatusFilter, setHealthStatusFilter] = useState("all");

  const [userPanelOpen, setUserPanelOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [userDraft, setUserDraft] = useState(emptyUserDraft);

  const [rulePanelOpen, setRulePanelOpen] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [ruleDraft, setRuleDraft] = useState(emptyRuleDraft);
  const [smtpConfig, setSmtpConfig] = useState({
    host: "smtp.erpdemo.local",
    port: "587",
    username: "noreply@erpdemo.local",
    senderName: "ERP",
    senderEmail: "noreply@erpdemo.local",
    useTls: true,
  });
  const [shippingConfigs, setShippingConfigs] = useState<Record<ShippingProvider, ShippingProviderConfig>>({
    fedex: {
      baseUrl: "https://api.fedex.com",
      accountId: "",
      apiKey: "",
      enabled: false,
    },
    dhl: {
      baseUrl: "https://api-eu.dhl.com",
      accountId: "",
      apiKey: "",
      enabled: false,
    },
    maersk: {
      baseUrl: "https://api.maersk.com",
      accountId: "",
      apiKey: "",
      enabled: false,
    },
  });

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 320);
    return () => window.clearTimeout(timer);
  }, []);

  const filteredUsers = useMemo(() => {
    const term = search.toLowerCase();
    return adminUsers.filter((user) => {
      const matchesSearch =
        !term ||
        user.name.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term) ||
        roleMeta[user.role].label.toLowerCase().includes(term);
      const matchesRole = userRoleFilter === "all" || user.role === userRoleFilter;
      const matchesStatus = userStatusFilter === "all" || user.status === userStatusFilter;
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [adminUsers, search, userRoleFilter, userStatusFilter]);

  const filteredRules = useMemo(() => {
    const term = search.toLowerCase();
    return approvalRules.filter((rule) => {
      const matchesSearch =
        !term ||
        rule.rule.toLowerCase().includes(term) ||
        rule.conditions.toLowerCase().includes(term) ||
        rule.helperText.toLowerCase().includes(term);
      const matchesModule = ruleModuleFilter === "all" || rule.appliesTo === ruleModuleFilter;
      const matchesStatus = ruleStatusFilter === "all" || rule.status === ruleStatusFilter;
      return matchesSearch && matchesModule && matchesStatus;
    });
  }, [approvalRules, ruleModuleFilter, ruleStatusFilter, search]);

  const filteredIntegrations = useMemo(() => {
    const term = search.toLowerCase();
    return integrations.filter((integration) => {
      const matchesSearch =
        !term ||
        integration.service.toLowerCase().includes(term) ||
        integration.type.toLowerCase().includes(term);
      const matchesStatus = integrationStatusFilter === "all" || integration.status === integrationStatusFilter;
      const matchesEnv = integrationEnvFilter === "all" || integration.environment === integrationEnvFilter;
      return matchesSearch && matchesStatus && matchesEnv;
    });
  }, [integrationEnvFilter, integrationStatusFilter, integrations, search]);

  const filteredHealthLogs = useMemo(() => {
    const term = search.toLowerCase();
    return healthLogs.filter((log) => {
      const matchesSearch =
        !term ||
        log.service.toLowerCase().includes(term) ||
        log.message.toLowerCase().includes(term);
      const matchesStatus = healthStatusFilter === "all" || log.status === healthStatusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [healthLogs, healthStatusFilter, search]);

  const connectedIntegrations = integrations.filter((integration) => integration.status === "Connected").length;
  const degradedIntegrations = integrations.filter((integration) => integration.status === "Degraded").length;
  const disconnectedIntegrations = integrations.filter((integration) => integration.status === "Disconnected").length;
  const fxIntegration = integrations.find((integration) => integration.id === "int-fx");
  const smtpIntegration = integrations.find((integration) => integration.id === "int-smtp");
  const shippingIntegration = integrations.find((integration) => integration.id === "int-shipping");
  const configuredShippingProviders = (Object.keys(shippingConfigs) as ShippingProvider[]).filter((provider) => {
    const config = shippingConfigs[provider];
    return config.enabled && config.baseUrl.trim() && config.apiKey.trim();
  }).length;
  const selectedRoleUsers = adminUsers.filter((user) => user.role === matrixRole);

  const getPermissionState = (role: DemoRole, moduleId: PermissionModuleId, capability: PermissionCapability) => {
    const baseline = rolePermissionPresets[role][moduleId][capability];
    const override = permissionOverrides[permissionKey(role, moduleId, capability)] ?? "inherit";
    const effective = override === "inherit" ? baseline : override === "allow";
    return { baseline, override, effective };
  };

  const permissionDiffs = useMemo(() => {
    const diffs: { moduleLabel: string; capabilityLabel: string; effective: boolean }[] = [];
    permissionModules.forEach((module) => {
      permissionCapabilities.forEach((capability) => {
        const state = getPermissionState(matrixRole, module.id, capability.id);
        if (state.effective !== state.baseline) {
          diffs.push({
            moduleLabel: module.label,
            capabilityLabel: capability.label,
            effective: state.effective,
          });
        }
      });
    });
    return diffs;
  }, [matrixRole, permissionOverrides]);

  const effectivePermissionCount = useMemo(() => {
    let count = 0;
    permissionModules.forEach((module) => {
      permissionCapabilities.forEach((capability) => {
        if (getPermissionState(matrixRole, module.id, capability.id).effective) {
          count += 1;
        }
      });
    });
    return count;
  }, [matrixRole, permissionOverrides]);

  const totalPermissionCells = permissionModules.length * permissionCapabilities.length;

  const userColumns: DataColumn<AdminUser>[] = [
    { key: "name", header: "Name", render: (user) => <span className="font-medium">{user.name}</span> },
    { key: "email", header: "Email", render: (user) => user.email },
    { key: "role", header: "Role", render: (user) => roleMeta[user.role].label },
    { key: "status", header: "Status", render: (user) => <StatusBadge status={user.status} /> },
    { key: "lastLogin", header: "Last Login", render: (user) => user.lastLogin },
    {
      key: "actions",
      header: "Actions",
      render: (user) => (
        <div className="flex gap-2">
          <button
            className={iconButtonClass}
            title="Edit Role Access"
            aria-label="Edit Role Access"
            onClick={() => {
              setEditingUserId(user.id);
              setUserDraft({ name: user.name, email: user.email, role: user.role });
              setMatrixRole(user.role);
              setUserPanelOpen(true);
            }}
          >
            <PenLine className="h-4 w-4" />
          </button>
          <button
            className={iconButtonClass}
            title={user.status === "Active" ? "Deactivate User" : "Activate User"}
            aria-label={user.status === "Active" ? "Deactivate User" : "Activate User"}
            onClick={() => {
              toggleUserStatus(user.id);
              setMessage(`User status updated for ${user.name}.`);
            }}
          >
            <Power className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  const ruleColumns: DataColumn<ApprovalRuleConfig>[] = [
    { key: "rule", header: "Rule", render: (rule) => <span className="font-medium">{rule.rule}</span> },
    { key: "module", header: "Applies To", render: (rule) => rule.appliesTo },
    { key: "conditions", header: "Conditions", render: (rule) => rule.conditions },
    { key: "approvers", header: "Approvers", render: (rule) => formatApprovers(rule.approvers) },
    { key: "status", header: "Status", render: (rule) => <StatusBadge status={rule.status} /> },
    { key: "updatedAt", header: "Updated", render: (rule) => rule.updatedAt },
    {
      key: "actions",
      header: "Actions",
      render: (rule) => (
        <div className="flex gap-2">
          <button
            className={iconButtonClass}
            title="Edit Rule"
            aria-label="Edit Rule"
            onClick={() => {
              setEditingRuleId(rule.id);
              setRuleDraft({
                rule: rule.rule,
                appliesTo: rule.appliesTo,
                conditions: rule.conditions,
                helperText: rule.helperText,
                approvers: rule.approvers,
              });
              setRulePanelOpen(true);
            }}
          >
            <PenLine className="h-4 w-4" />
          </button>
          <button
            className={iconButtonClass}
            title={rule.status === "Active" ? "Disable Rule" : "Enable Rule"}
            aria-label={rule.status === "Active" ? "Disable Rule" : "Enable Rule"}
            onClick={() => {
              toggleApprovalRule(rule.id, actorId);
              setMessage(`Rule status toggled for "${rule.rule}".`);
            }}
          >
            <Power className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  const integrationColumns: DataColumn<IntegrationService>[] = [
    { key: "service", header: "Service", render: (integration) => <span className="font-medium">{integration.service}</span> },
    { key: "type", header: "Type", render: (integration) => integration.type },
    { key: "environment", header: "Environment", render: (integration) => integration.environment },
    { key: "status", header: "Status", render: (integration) => <StatusBadge status={integration.status} /> },
    { key: "lastSync", header: "Last Sync", render: (integration) => integration.lastSync },
    {
      key: "actions",
      header: "Actions",
      render: (integration) => (
        <button
          className={iconButtonClass}
          title="Toggle Integration"
          aria-label="Toggle Integration"
          onClick={() => {
            toggleIntegration(integration.id, actorId);
            setMessage(`Integration status cycled for ${integration.service}.`);
          }}
        >
          <Power className="h-4 w-4" />
        </button>
      ),
    },
  ];

  const healthLogColumns: DataColumn<HealthLogEntry>[] = [
    { key: "service", header: "Service", render: (log) => <span className="font-medium">{log.service}</span> },
    { key: "message", header: "Message", render: (log) => log.message },
    { key: "status", header: "Status", render: (log) => <StatusBadge status={log.status} /> },
    { key: "timestamp", header: "Timestamp", render: (log) => log.timestamp },
  ];

  const openUserCreate = () => {
    setEditingUserId(null);
    setUserDraft(emptyUserDraft);
    setUserPanelOpen(true);
  };

  const saveUserDraft = () => {
    if (!userDraft.name.trim() || !userDraft.email.trim()) {
      setMessage("Name and email are required.");
      return;
    }
    if (editingUserId) {
      updateAdminUser(editingUserId, {
        name: userDraft.name.trim(),
        email: userDraft.email.trim(),
        role: userDraft.role,
        lastLogin: new Date().toISOString().slice(0, 16).replace("T", " "),
      });
      setMessage("User role access updated.");
    } else {
      createAdminUser(userDraft);
      setMessage("User created.");
    }
    setUserPanelOpen(false);
  };

  const openRuleCreate = () => {
    setEditingRuleId(null);
    setRuleDraft(emptyRuleDraft);
    setRulePanelOpen(true);
  };

  const saveRuleDraft = () => {
    if (!ruleDraft.rule.trim() || !ruleDraft.conditions.trim() || !ruleDraft.helperText.trim()) {
      setMessage("Rule, conditions and helper text are required.");
      return;
    }
    if (!ruleDraft.approvers.length) {
      setMessage("Select at least one approver.");
      return;
    }
    if (editingRuleId) {
      updateApprovalRule(
        editingRuleId,
        {
          rule: ruleDraft.rule.trim(),
          appliesTo: ruleDraft.appliesTo,
          conditions: ruleDraft.conditions.trim(),
          helperText: ruleDraft.helperText.trim(),
          approvers: ruleDraft.approvers,
        },
        actorId,
      );
      setMessage("Approval rule updated.");
    } else {
      addApprovalRule(
        {
          rule: ruleDraft.rule.trim(),
          appliesTo: ruleDraft.appliesTo,
          conditions: ruleDraft.conditions.trim(),
          helperText: ruleDraft.helperText.trim(),
          approvers: ruleDraft.approvers,
        },
        actorId,
      );
      setMessage("Approval rule added.");
    }
    setRulePanelOpen(false);
  };

  const togglePermissionOverride = (moduleId: PermissionModuleId, capability: PermissionCapability) => {
    const key = permissionKey(matrixRole, moduleId, capability);
    setPermissionOverrides((current) => {
      const currentValue = current[key] ?? "inherit";
      const nextValue: PermissionOverride =
        currentValue === "inherit" ? "allow" : currentValue === "allow" ? "deny" : "inherit";
      const next = { ...current };
      if (nextValue === "inherit") {
        delete next[key];
      } else {
        next[key] = nextValue;
      }
      return next;
    });
  };

  const resetPermissionOverridesForRole = () => {
    const rolePrefix = `${matrixRole}::`;
    setPermissionOverrides((current) =>
      Object.fromEntries(Object.entries(current).filter(([key]) => !key.startsWith(rolePrefix))),
    );
    setMessage(`Permission overrides reset for ${roleMeta[matrixRole].label}.`);
  };

  const activeRuleForQuotes = approvalRules.find((rule) => rule.appliesTo === "Quotations" && rule.status === "Active");
  const activeRuleForOrders = approvalRules.find((rule) => rule.appliesTo === "Sales Orders" && rule.status === "Active");

  const filtersByTab = {
    users: [
      {
        id: "role",
        label: "Role",
        value: userRoleFilter,
        onChange: setUserRoleFilter,
        options: [{ label: "All", value: "all" }, ...allRoles.map((role) => ({ label: roleMeta[role].label, value: role }))],
      },
      {
        id: "status",
        label: "Status",
        value: userStatusFilter,
        onChange: setUserStatusFilter,
        options: [
          { label: "All", value: "all" },
          { label: "Active", value: "Active" },
          { label: "Inactive", value: "Inactive" },
        ],
      },
    ],
    rules: [
      {
        id: "module",
        label: "Module",
        value: ruleModuleFilter,
        onChange: setRuleModuleFilter,
        options: [
          { label: "All", value: "all" },
          { label: "Quotations", value: "Quotations" },
          { label: "Orders", value: "Sales Orders" },
          { label: "Proforma Invoices", value: "Proforma Invoices" },
        ],
      },
      {
        id: "ruleStatus",
        label: "Rule Status",
        value: ruleStatusFilter,
        onChange: setRuleStatusFilter,
        options: [
          { label: "All", value: "all" },
          { label: "Active", value: "Active" },
          { label: "Inactive", value: "Inactive" },
        ],
      },
    ],
    integrations: [
      {
        id: "integrationStatus",
        label: "Status",
        value: integrationStatusFilter,
        onChange: setIntegrationStatusFilter,
        options: [
          { label: "All", value: "all" },
          { label: "Connected", value: "Connected" },
          { label: "Degraded", value: "Degraded" },
          { label: "Disconnected", value: "Disconnected" },
        ],
      },
      {
        id: "env",
        label: "Environment",
        value: integrationEnvFilter,
        onChange: setIntegrationEnvFilter,
        options: [
          { label: "All", value: "all" },
          { label: "Sandbox", value: "Sandbox" },
          { label: "Production", value: "Production" },
        ],
      },
    ],
    health: [
      {
        id: "healthStatus",
        label: "Log Severity",
        value: healthStatusFilter,
        onChange: setHealthStatusFilter,
        options: [
          { label: "All", value: "all" },
          { label: "Info", value: "Info" },
          { label: "Warning", value: "Warning" },
          { label: "Critical", value: "Critical" },
        ],
      },
    ],
    permissions: [],
    forex: [],
    smtp: [],
    shipping: [],
  };
  const iconButtonClass =
    "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100";
  const iconButtonActiveClass =
    "inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white hover:bg-slate-800";

  const pageActionByTab: Partial<Record<AdminTab, { label: string; icon: LucideIcon; onClick: () => void }>> = {
    users: { label: "Create User", icon: UserPlus, onClick: openUserCreate },
    rules: { label: "Add Approval Rule", icon: Shield, onClick: openRuleCreate },
    integrations: {
      label: "Refresh Integrations",
      icon: RefreshCw,
      onClick: () => setMessage("Integration refresh placeholder triggered."),
    },
    forex: { label: "Check FX Source", icon: DollarSign, onClick: () => setMessage("FX source sync check triggered.") },
    smtp: { label: "Test SMTP Connection", icon: Mail, onClick: () => setMessage("SMTP connection test triggered.") },
    health: { label: "View Health Logs", icon: Activity, onClick: () => setMessage("Health logs viewed.") },
  };
  const pageAction = pageActionByTab[activeTab];

  const loadingState = (
    <section className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 shadow-panel">
      <p className="text-sm text-slate-600">Loading administration workspace...</p>
    </section>
  );

  return (
    <div className="space-y-3">
      <PageHeader
        title="Administration"
        subtitle="Users, role visibility, approval workflows, integrations and system health."
        primaryAction={
          pageAction ? (
            <button
              className={iconButtonActiveClass}
              title={pageAction.label}
              aria-label={pageAction.label}
              onClick={pageAction.onClick}
            >
              <pageAction.icon className="h-4 w-4" />
            </button>
          ) : undefined
        }
        secondaryActions={
          <button
            className={showFilters ? iconButtonActiveClass : iconButtonClass}
            title={showFilters ? "Hide Search And Filters" : "Show Search And Filters"}
            aria-label={showFilters ? "Hide Search And Filters" : "Show Search And Filters"}
            onClick={() => setShowFilters((current) => !current)}
          >
            <Search className="h-4 w-4" />
          </button>
        }
      />

      <section className="rounded-xl border border-slate-200 bg-white p-1.5 shadow-panel">
        <div className="flex flex-wrap gap-1.5">
          {adminTabs.map((tab) => (
            <button
              key={tab.id}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold uppercase tracking-wide ${
                activeTab === tab.id ? "bg-slate-900 text-white" : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
              }`}
              title={tab.label}
              aria-label={tab.label}
              onClick={() => {
                setActiveTab(tab.id);
                setSearch("");
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {message ? <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-sm text-emerald-700">{message}</div> : null}

      {showFilters ? (
        <FilterBar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search current admin tab"
          filters={filtersByTab[activeTab]}
          compact
        />
      ) : null}

      {loading ? loadingState : null}

      {!loading && activeTab === "users" ? (
        <section className="space-y-3">
          <DataTable columns={userColumns} rows={filteredUsers} rowKey={(user) => user.id} />
        </section>
      ) : null}

      {!loading && activeTab === "permissions" ? (
        <section className="space-y-3">
          <section className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 shadow-panel">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Role Permission Studio</h3>
                <p className="text-xs text-slate-500">Preset baseline plus override diff for the selected role.</p>
              </div>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
                  <span>Role</span>
                  <select
                    className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700"
                    value={matrixRole}
                    onChange={(event) => setMatrixRole(event.target.value as DemoRole)}
                  >
                    {allRoles.map((role) => (
                      <option key={role} value={role}>
                        {roleMeta[role].label}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  className={iconButtonClass}
                  title="Reset Role Permission Overrides"
                  aria-label="Reset Role Permission Overrides"
                  onClick={resetPermissionOverridesForRole}
                  disabled={!permissionDiffs.length}
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="min-w-full text-xs">
                  <thead className="bg-slate-100 text-slate-600">
                    <tr>
                      <th className="px-2.5 py-2 text-left font-semibold uppercase tracking-wide">Module</th>
                      {permissionCapabilities.map((capability) => (
                        <th key={capability.id} className="px-2 py-2 text-center font-semibold uppercase tracking-wide">
                          {capability.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {permissionModules.map((module) => (
                      <tr key={module.id} className="border-t border-slate-200">
                        <td className="px-2.5 py-2">
                          <p className="font-medium text-slate-900">{module.label}</p>
                          <p className="text-[11px] text-slate-500">{module.domain}</p>
                        </td>
                        {permissionCapabilities.map((capability) => {
                          const state = getPermissionState(matrixRole, module.id, capability.id);
                          const stateTone =
                            state.override === "deny"
                              ? "border-rose-300 bg-rose-50 text-rose-700"
                              : state.override === "allow"
                                ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                                : state.effective
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                                  : "border-slate-300 bg-white text-slate-500";
                          const stateLabel =
                            state.override === "inherit"
                              ? `Inherit (${state.baseline ? "Allowed" : "Blocked"})`
                              : state.override === "allow"
                                ? "Allow"
                                : "Deny";
                          return (
                            <td key={`${module.id}-${capability.id}`} className="px-2 py-1.5 text-center">
                              <button
                                className={`inline-flex h-7 w-7 items-center justify-center rounded-md border ${stateTone}`}
                                title={`${module.label} · ${capability.label}: ${stateLabel}`}
                                aria-label={`${module.label} ${capability.label} ${stateLabel}`}
                                onClick={() => {
                                  togglePermissionOverride(module.id, capability.id);
                                  setMessage(`Permission updated: ${module.label} -> ${capability.label} (${stateLabel}).`);
                                }}
                              >
                                {state.override === "deny" ? (
                                  <X className="h-3.5 w-3.5" />
                                ) : state.effective ? (
                                  <Check className="h-3.5 w-3.5" />
                                ) : (
                                  <Minus className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-3">
                <SummaryPanel
                  title="Override Impact"
                  items={[
                    { label: "Role", value: roleMeta[matrixRole].label },
                    { label: "Users In Role", value: String(selectedRoleUsers.length) },
                    {
                      label: "Active Users",
                      value: String(selectedRoleUsers.filter((user) => user.status === "Active").length),
                    },
                    { label: "Changed Permissions", value: String(permissionDiffs.length) },
                    { label: "Effective Grants", value: `${effectivePermissionCount}/${totalPermissionCells}` },
                  ]}
                />
                <section className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700">Diff Preview</h4>
                  {permissionDiffs.length ? (
                    <div className="mt-2 space-y-1">
                      {permissionDiffs.slice(0, 8).map((diff) => (
                        <p key={`${diff.moduleLabel}-${diff.capabilityLabel}`} className="text-xs text-slate-700">
                          {diff.moduleLabel} - {diff.capabilityLabel}: {diff.effective ? "Allowed" : "Denied"}
                        </p>
                      ))}
                      {permissionDiffs.length > 8 ? (
                        <p className="text-[11px] font-medium text-slate-500">+{permissionDiffs.length - 8} more changes</p>
                      ) : null}
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-slate-600">No overrides applied. Current role is using preset defaults.</p>
                  )}
                </section>
              </div>
            </div>
          </section>
        </section>
      ) : null}

      {!loading && activeTab === "rules" ? (
        <section className="space-y-3">
          <DataTable columns={ruleColumns} rows={filteredRules} rowKey={(rule) => rule.id} />
          <section className="grid gap-3 lg:grid-cols-2">
            <SummaryPanel
              title="Quote Approval Helper Preview"
              items={[
                { label: "Active Rule", value: activeRuleForQuotes?.rule ?? "No active rule" },
                { label: "Approvers", value: activeRuleForQuotes ? formatApprovers(activeRuleForQuotes.approvers) : "N/A" },
                { label: "Helper Text", value: activeRuleForQuotes?.helperText ?? "Default flow applies." },
              ]}
            />
            <SummaryPanel
              title="Order Approval Helper Preview"
              items={[
                { label: "Active Rule", value: activeRuleForOrders?.rule ?? "No active rule" },
                { label: "Approvers", value: activeRuleForOrders ? formatApprovers(activeRuleForOrders.approvers) : "N/A" },
                { label: "Helper Text", value: activeRuleForOrders?.helperText ?? "Default flow applies." },
              ]}
            />
          </section>
        </section>
      ) : null}

      {!loading && activeTab === "integrations" ? (
        <section className="space-y-3">
          <section className="grid gap-3 md:grid-cols-3">
            <SummaryPanel
              title="Integration Summary"
              items={[
                { label: "Connected", value: String(connectedIntegrations) },
                { label: "Degraded", value: String(degradedIntegrations) },
                { label: "Disconnected", value: String(disconnectedIntegrations) },
              ]}
            />
            <SummaryPanel
              title="Environment Coverage"
              items={[
                { label: "Production", value: String(integrations.filter((item) => item.environment === "Production").length) },
                { label: "Sandbox", value: String(integrations.filter((item) => item.environment === "Sandbox").length) },
                { label: "Total", value: String(integrations.length) },
              ]}
            />
            <SummaryPanel
              title="Demo Note"
              items={[
                { label: "Behavior", value: "Toggle cycles Connected -> Degraded -> Disconnected." },
                { label: "Scope", value: "UI-only; no real external integration calls." },
              ]}
            />
          </section>
          <DataTable columns={integrationColumns} rows={filteredIntegrations} rowKey={(integration) => integration.id} />
        </section>
      ) : null}

      {!loading && activeTab === "health" ? (
        <section className="space-y-3">
          {healthMetrics.length ? (
            <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {healthMetrics.map((metric: SystemHealthMetric) => (
                <article key={metric.id} className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 shadow-panel">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{metric.metric}</h3>
                    <StatusBadge status={metric.status} />
                  </div>
                  <p className="mt-2 text-xl font-semibold text-slate-900">{metric.value}</p>
                  <p className="mt-1 text-xs text-slate-600">{metric.note}</p>
                  <p className="mt-2 text-[11px] text-slate-500">Updated {metric.updatedAt}</p>
                </article>
              ))}
            </section>
          ) : (
            <EmptyState title="No health metrics" description="System metrics will appear here once configured." />
          )}
          <DataTable columns={healthLogColumns} rows={filteredHealthLogs} rowKey={(log) => log.id} />
        </section>
      ) : null}

      {!loading && activeTab === "forex" ? (
        <section className="space-y-3">
          <SummaryPanel
            title="FX Source Readiness"
            items={[
              {
                label: "Requirement",
                value: "Exchange rates should be retrievable from an FX source for pricing, quotation and payment use cases.",
              },
              { label: "Configured Source", value: fxIntegration?.service ?? "Not configured" },
              { label: "Connection Status", value: fxIntegration?.status ?? "Unknown" },
              { label: "Last Sync", value: fxIntegration?.lastSync ?? "N/A" },
            ]}
          />
          <section className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 shadow-panel">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Coverage</h3>
            <p className="mt-2 text-sm text-slate-600">
              Exchange-rate retrieval is used by pricing, quotation and payment workflows. Configure and monitor the FX source here.
            </p>
          </section>
        </section>
      ) : null}

      {!loading && activeTab === "smtp" ? (
        <section className="space-y-3">
          <SummaryPanel
            title="SMTP Gateway Status"
            items={[
              { label: "Service", value: smtpIntegration?.service ?? "Not configured" },
              { label: "Environment", value: smtpIntegration?.environment ?? "Unknown" },
              { label: "Connection Status", value: smtpIntegration?.status ?? "Unknown" },
              { label: "Last Sync", value: smtpIntegration?.lastSync ?? "N/A" },
            ]}
          />
          <section className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 shadow-panel">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">SMTP Settings</h3>
            <p className="mt-2 text-sm text-slate-600">Configure SMTP server details for notifications and document dispatch.</p>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">SMTP Host</span>
                <input
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  value={smtpConfig.host}
                  onChange={(event) => setSmtpConfig((current) => ({ ...current, host: event.target.value }))}
                />
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">Port</span>
                <input
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  value={smtpConfig.port}
                  onChange={(event) => setSmtpConfig((current) => ({ ...current, port: event.target.value }))}
                />
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">Username</span>
                <input
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  value={smtpConfig.username}
                  onChange={(event) => setSmtpConfig((current) => ({ ...current, username: event.target.value }))}
                />
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">Sender Name</span>
                <input
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  value={smtpConfig.senderName}
                  onChange={(event) => setSmtpConfig((current) => ({ ...current, senderName: event.target.value }))}
                />
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">Sender Email</span>
                <input
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  value={smtpConfig.senderEmail}
                  onChange={(event) => setSmtpConfig((current) => ({ ...current, senderEmail: event.target.value }))}
                />
              </label>
              <label className="flex items-center gap-2 pt-6 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={smtpConfig.useTls}
                  onChange={(event) => setSmtpConfig((current) => ({ ...current, useTls: event.target.checked }))}
                />
                Use TLS/STARTTLS
              </label>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                className={iconButtonActiveClass}
                title="Save SMTP Configuration"
                aria-label="Save SMTP Configuration"
                onClick={() => setMessage("SMTP configuration saved (demo).")}
              >
                <Save className="h-4 w-4" />
              </button>
            </div>
          </section>
        </section>
      ) : null}

      {!loading && activeTab === "shipping" ? (
        <section className="space-y-3">
          <SummaryPanel
            title="Shipping API Setup"
            items={[
              { label: "Providers", value: "FedEx, DHL, Maersk" },
              { label: "Configured Providers", value: String(configuredShippingProviders) },
              { label: "Connector Status", value: shippingIntegration?.status ?? "Unknown" },
              { label: "Last Sync", value: shippingIntegration?.lastSync ?? "N/A" },
            ]}
          />
          <section className="grid gap-3 lg:grid-cols-3">
            {(["fedex", "dhl", "maersk"] as ShippingProvider[]).map((provider) => (
              <article key={provider} className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 shadow-panel">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">{shippingProviderLabels[provider]}</h3>
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={shippingConfigs[provider].enabled}
                      onChange={(event) =>
                        setShippingConfigs((current) => ({
                          ...current,
                          [provider]: { ...current[provider], enabled: event.target.checked },
                        }))
                      }
                    />
                    Enabled
                  </label>
                </div>
                <div className="mt-3 space-y-2">
                  <label className="space-y-1">
                    <span className="text-xs font-medium text-slate-700">Base URL</span>
                    <input
                      className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
                      value={shippingConfigs[provider].baseUrl}
                      onChange={(event) =>
                        setShippingConfigs((current) => ({
                          ...current,
                          [provider]: { ...current[provider], baseUrl: event.target.value },
                        }))
                      }
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-medium text-slate-700">Account ID</span>
                    <input
                      className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
                      value={shippingConfigs[provider].accountId}
                      onChange={(event) =>
                        setShippingConfigs((current) => ({
                          ...current,
                          [provider]: { ...current[provider], accountId: event.target.value },
                        }))
                      }
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-medium text-slate-700">API Key</span>
                    <input
                      className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
                      value={shippingConfigs[provider].apiKey}
                      onChange={(event) =>
                        setShippingConfigs((current) => ({
                          ...current,
                          [provider]: { ...current[provider], apiKey: event.target.value },
                        }))
                      }
                    />
                  </label>
                </div>
              </article>
            ))}
          </section>
          <section className="flex justify-end">
            <button
              className={iconButtonActiveClass}
              title="Save Shipping API Configuration"
              aria-label="Save Shipping API Configuration"
              onClick={() => setMessage("Shipping API configuration saved (demo).")}
            >
              <Save className="h-4 w-4" />
            </button>
          </section>
        </section>
      ) : null}

      <SlidePanel
        open={userPanelOpen}
        title={editingUserId ? "Edit Role Access" : "Create User"}
        description="Manage profile and role assignment for demo access."
        onClose={() => setUserPanelOpen(false)}
      >
        <div className="space-y-3">
          <label className="space-y-1">
            <span className="text-sm font-medium text-slate-700">Name</span>
            <input
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              value={userDraft.name}
              onChange={(event) => setUserDraft((current) => ({ ...current, name: event.target.value }))}
            />
          </label>
          <label className="space-y-1">
            <span className="text-sm font-medium text-slate-700">Email</span>
            <input
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              value={userDraft.email}
              onChange={(event) => setUserDraft((current) => ({ ...current, email: event.target.value }))}
            />
          </label>
          <label className="space-y-1">
            <span className="text-sm font-medium text-slate-700">Role</span>
            <select
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              value={userDraft.role}
              onChange={(event) => setUserDraft((current) => ({ ...current, role: event.target.value as DemoRole }))}
            >
              {allRoles.map((role) => (
                <option key={role} value={role}>
                  {roleMeta[role].label}
                </option>
              ))}
            </select>
          </label>
          <div className="flex justify-end gap-2">
            <button
              className={iconButtonClass}
              title="Cancel"
              aria-label="Cancel"
              onClick={() => setUserPanelOpen(false)}
            >
              <X className="h-4 w-4" />
            </button>
            <button
              className={iconButtonActiveClass}
              title={editingUserId ? "Save Changes" : "Create User"}
              aria-label={editingUserId ? "Save Changes" : "Create User"}
              onClick={saveUserDraft}
            >
              <Check className="h-4 w-4" />
            </button>
          </div>
        </div>
      </SlidePanel>

      <SlidePanel
        open={rulePanelOpen}
        title={editingRuleId ? "Edit Approval Rule" : "Add Approval Rule"}
        description="Update conditions and helper text used in quote/order screens."
        onClose={() => setRulePanelOpen(false)}
      >
        <div className="space-y-3">
          <label className="space-y-1">
            <span className="text-sm font-medium text-slate-700">Rule Name</span>
            <input
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              value={ruleDraft.rule}
              onChange={(event) => setRuleDraft((current) => ({ ...current, rule: event.target.value }))}
            />
          </label>
          <label className="space-y-1">
            <span className="text-sm font-medium text-slate-700">Applies To</span>
            <select
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              value={ruleDraft.appliesTo}
              onChange={(event) =>
                setRuleDraft((current) => ({ ...current, appliesTo: event.target.value as ApprovalRuleModule }))
              }
            >
              <option value="Quotations">Quotations</option>
              <option value="Sales Orders">Orders</option>
              <option value="Proforma Invoices">Proforma Invoices</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-sm font-medium text-slate-700">Conditions</span>
            <textarea
              rows={2}
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              value={ruleDraft.conditions}
              onChange={(event) => setRuleDraft((current) => ({ ...current, conditions: event.target.value }))}
            />
          </label>
          <fieldset className="space-y-1">
            <legend className="text-sm font-medium text-slate-700">Approvers</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {allRoles.map((role) => (
                <label key={role} className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={ruleDraft.approvers.includes(role)}
                    onChange={() =>
                      setRuleDraft((current) => ({
                        ...current,
                        approvers: current.approvers.includes(role)
                          ? current.approvers.filter((item) => item !== role)
                          : [...current.approvers, role],
                      }))
                    }
                  />
                  <span>{roleMeta[role].label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="space-y-1">
            <span className="text-sm font-medium text-slate-700">Helper Text</span>
            <textarea
              rows={3}
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              value={ruleDraft.helperText}
              onChange={(event) => setRuleDraft((current) => ({ ...current, helperText: event.target.value }))}
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              className={iconButtonClass}
              title="Cancel"
              aria-label="Cancel"
              onClick={() => setRulePanelOpen(false)}
            >
              <X className="h-4 w-4" />
            </button>
            <button
              className={iconButtonActiveClass}
              title={editingRuleId ? "Save Rule" : "Add Rule"}
              aria-label={editingRuleId ? "Save Rule" : "Add Rule"}
              onClick={saveRuleDraft}
            >
              <Check className="h-4 w-4" />
            </button>
          </div>
        </div>
      </SlidePanel>

    </div>
  );
}



