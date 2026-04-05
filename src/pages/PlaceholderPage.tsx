import { useNavigate, useParams } from "react-router-dom";

import { EmptyState } from "../components/shared/EmptyState";
import { PageHeader } from "../components/shared/PageHeader";

interface PlaceholderPageProps {
  routeTitle: string;
  routePath: string;
  description: string;
}

export function PlaceholderPage({ routeTitle, routePath, description }: PlaceholderPageProps) {
  const navigate = useNavigate();
  const params = useParams();
  const hasParams = Object.keys(params).length > 0;

  return (
    <div className="space-y-4">
      <PageHeader
        title={routeTitle}
        subtitle={description}
        chips={
          <span className="rounded-full border border-slate-300 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700">
            Stage 00 Placeholder
          </span>
        }
        primaryAction={
          <button
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            onClick={() => navigate("/dashboard")}
          >
            Back to Dashboard
          </button>
        }
      />
      <EmptyState
        title="Screen scaffolding complete"
        description={`This route is registered and ready for module implementation in later stages. Path: ${routePath}${
          hasParams ? ` | Params: ${JSON.stringify(params)}` : ""
        }`}
      />
    </div>
  );
}

