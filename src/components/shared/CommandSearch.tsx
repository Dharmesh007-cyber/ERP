import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUpRight, Search } from "lucide-react";

import type { AppRoute } from "../../config/routes";

interface CommandSearchProps {
  open: boolean;
  routes: AppRoute[];
  onOpenChange: (open: boolean) => void;
}

export function CommandSearch({ open, routes, onOpenChange }: CommandSearchProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const filteredRoutes = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      return routes;
    }
    return routes.filter((route) => {
      const routeTitle = route.title.toLowerCase();
      const routePath = route.path.toLowerCase();
      return routeTitle.includes(normalized) || routePath.includes(normalized);
    });
  }, [query, routes]);

  const handleNavigate = (path: string) => {
    navigate(path);
    setQuery("");
    onOpenChange(false);
  };

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center bg-slate-900/30 px-4 pt-24">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
        <label className="flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2">
          <Search className="h-4 w-4 text-slate-500" />
          <input
            autoFocus
            placeholder="Search routes or modules..."
            className="w-full border-none bg-transparent text-sm text-slate-900 outline-none"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <ul className="mt-3 max-h-[50vh] space-y-1 overflow-auto">
          {filteredRoutes.map((route) => (
            <li key={route.path}>
              <button
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-slate-100"
                onClick={() => handleNavigate(route.path)}
              >
                <span>
                  <span className="block text-sm font-medium text-slate-900">{route.title}</span>
                  <span className="text-xs text-slate-500">{route.path}</span>
                </span>
                <ArrowUpRight className="h-4 w-4 text-slate-500" />
              </button>
            </li>
          ))}
          {!filteredRoutes.length ? (
            <li className="rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-600">
              No route matches this search.
            </li>
          ) : null}
        </ul>
        <div className="mt-3 flex justify-end">
          <button
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            onClick={() => onOpenChange(false)}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
