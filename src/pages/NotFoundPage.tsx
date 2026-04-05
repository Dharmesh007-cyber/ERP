import { Link } from "react-router-dom";

import { EmptyState } from "../components/shared/EmptyState";
import { PageHeader } from "../components/shared/PageHeader";

export function NotFoundPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Route Not Found" subtitle="The requested workspace route does not exist." />
      <EmptyState
        title="404: Unknown route"
        description="Use dashboard navigation or command search to move to a valid ERP screen."
        cta={
          <Link
            to="/dashboard"
            className="inline-flex rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Open Dashboard
          </Link>
        }
      />
    </div>
  );
}

