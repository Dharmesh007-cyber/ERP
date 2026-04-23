import { useState } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { PageHeader } from "../components/shared/PageHeader";
import { allRoles, roleMeta } from "../config/roles";
import { useAdminStore } from "../store/admin-store";
import type { DemoRole } from "../types/domain";

const emptyUserDraft = {
  name: "",
  email: "",
  role: "sales_manager" as DemoRole,
};

export function AdminUserBuilderPage() {
  const navigate = useNavigate();
  const { createAdminUser } = useAdminStore((state) => ({
    createAdminUser: state.createAdminUser,
  }));

  const [draft, setDraft] = useState(emptyUserDraft);
  const [message, setMessage] = useState("");

  const onSave = () => {
    if (!draft.name.trim() || !draft.email.trim()) {
      setMessage("Name and email are required.");
      return;
    }
    createAdminUser({
      name: draft.name.trim(),
      email: draft.email.trim(),
      role: draft.role,
    });
    navigate("/admin");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Create User"
        subtitle="Create a demo user and assign role access."
        primaryAction={
          <button
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 px-3 text-sm font-medium text-white transition hover:bg-slate-800"
            onClick={onSave}
            title="Create user"
            aria-label="Create user"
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
        <div className="grid gap-4 lg:grid-cols-2">
          <label className="space-y-1">
            <span className="text-sm font-medium text-slate-700">Name *</span>
            <input
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              value={draft.name}
              onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g. Rohit Sharma"
            />
          </label>
          <label className="space-y-1">
            <span className="text-sm font-medium text-slate-700">Email *</span>
            <input
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              value={draft.email}
              onChange={(e) => setDraft((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="e.g. rohit@company.com"
            />
          </label>
        </div>

        <label className="mt-4 space-y-1">
          <span className="text-sm font-medium text-slate-700">Role</span>
          <select
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
            value={draft.role}
            onChange={(e) => setDraft((prev) => ({ ...prev, role: e.target.value as DemoRole }))}
          >
            {allRoles.map((role) => (
              <option key={role} value={role}>
                {roleMeta[role].label}
              </option>
            ))}
          </select>
        </label>
      </section>
    </div>
  );
}

