import { useState } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { PageHeader } from "../components/shared/PageHeader";
import { allRoles, roleMeta } from "../config/roles";
import { useAdminStore } from "../store/admin-store";
import { useDemoStore } from "../store/demo-store";
import type { ApprovalRuleModule, DemoRole } from "../types/domain";

const emptyRuleDraft = {
  rule: "",
  appliesTo: "Quotations" as ApprovalRuleModule,
  conditions: "",
  helperText: "",
  approvers: ["sales_head", "finance_team"] as DemoRole[],
};

function actorForRole(currentRole: DemoRole, users: { id: string; role: DemoRole }[]) {
  return users.find((user) => user.role === currentRole)?.id ?? users.find((user) => user.role === "admin")?.id ?? users[0]?.id ?? "usr-admin-01";
}

export function ApprovalRuleBuilderPage() {
  const navigate = useNavigate();
  const currentRole = useDemoStore((state) => state.currentRole);
  const { adminUsers, addApprovalRule } = useAdminStore((state) => ({
    adminUsers: state.adminUsers,
    addApprovalRule: state.addApprovalRule,
  }));

  const actorId = actorForRole(currentRole, adminUsers);
  const [draft, setDraft] = useState(emptyRuleDraft);
  const [message, setMessage] = useState("");

  const toggleApprover = (role: DemoRole) => {
    setDraft((prev) => {
      const exists = prev.approvers.includes(role);
      return { ...prev, approvers: exists ? prev.approvers.filter((r) => r !== role) : [...prev.approvers, role] };
    });
  };

  const onSave = () => {
    if (!draft.rule.trim() || !draft.conditions.trim() || !draft.helperText.trim()) {
      setMessage("Rule, conditions and helper text are required.");
      return;
    }
    if (!draft.approvers.length) {
      setMessage("Select at least one approver.");
      return;
    }
    addApprovalRule(
      {
        rule: draft.rule.trim(),
        appliesTo: draft.appliesTo,
        conditions: draft.conditions.trim(),
        helperText: draft.helperText.trim(),
        approvers: draft.approvers,
      },
      actorId,
    );
    navigate("/admin");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Add Approval Rule"
        subtitle="Update conditions and helper text used in quote/order screens."
        primaryAction={
          <button
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 px-3 text-sm font-medium text-white transition hover:bg-slate-800"
            onClick={onSave}
            title="Save rule"
            aria-label="Save rule"
          >
            <Check className="h-4 w-4" />
            Save
          </button>
        }
        secondaryActions={
          <button
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            onClick={() => navigate(-1)}
            title="Back"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
        }
      />

      {message ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">{message}</div>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-panel">
        <label className="block space-y-1">
          <span className="text-sm font-medium text-slate-700">Rule name *</span>
          <input
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
            value={draft.rule}
            onChange={(e) => setDraft((prev) => ({ ...prev, rule: e.target.value }))}
            placeholder="e.g. Quote approval required above USD 50,000"
          />
        </label>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Applies to</span>
            <select
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              value={draft.appliesTo}
              onChange={(e) => setDraft((prev) => ({ ...prev, appliesTo: e.target.value as ApprovalRuleModule }))}
            >
              <option value="Quotations">Quotations</option>
              <option value="Sales Orders">Orders</option>
              <option value="Proforma Invoices">Proforma Invoices</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Approvers *</span>
            <div className="grid gap-2 sm:grid-cols-2">
              {allRoles.map((role) => (
                <button
                  key={role}
                  type="button"
                  className={`rounded-lg border px-3 py-2 text-left text-sm transition ${
                    draft.approvers.includes(role)
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                  onClick={() => toggleApprover(role)}
                >
                  {roleMeta[role].label}
                </button>
              ))}
            </div>
          </label>
        </div>

        <label className="mt-4 block space-y-1">
          <span className="text-sm font-medium text-slate-700">Conditions *</span>
          <textarea
            rows={3}
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
            value={draft.conditions}
            onChange={(e) => setDraft((prev) => ({ ...prev, conditions: e.target.value }))}
            placeholder="e.g. Amount > 50,000 OR Partial payment flagged"
          />
        </label>

        <label className="mt-4 block space-y-1">
          <span className="text-sm font-medium text-slate-700">Helper text *</span>
          <textarea
            rows={3}
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
            value={draft.helperText}
            onChange={(e) => setDraft((prev) => ({ ...prev, helperText: e.target.value }))}
            placeholder="Explain what the approver should check and why."
          />
        </label>
      </section>
    </div>
  );
}

