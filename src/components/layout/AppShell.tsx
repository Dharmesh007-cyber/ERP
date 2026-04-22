import { useEffect, useMemo } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Check, ChevronLeft, ChevronRight, LayoutDashboard, Search } from "lucide-react";

import { routeLabelForPath, sidebarRoutesByFlow } from "../../config/routes";
import { allRoles, roleMeta } from "../../config/roles";
import { cn } from "../../lib/utils";
import { mockService } from "../../services/mock-service";
import { useAcknowledgementStore } from "../../store/ack-store";
import { useDemoStore } from "../../store/demo-store";
import { useLCStore } from "../../store/lc-store";
import { useSalesOrderStore } from "../../store/order-store";
import { useShipmentStore } from "../../store/shipment-store";
import { CommandSearch } from "../shared/CommandSearch";

export function AppShell() {
  const location = useLocation();
  const currentRole = useDemoStore((state) => state.currentRole);
  const setRole = useDemoStore((state) => state.setRole);
  const sidebarCollapsed = useDemoStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useDemoStore((state) => state.toggleSidebar);
  const commandOpen = useDemoStore((state) => state.commandOpen);
  const setCommandOpen = useDemoStore((state) => state.setCommandOpen);
  const workflowModeEnabled = useDemoStore((state) => state.workflowModeEnabled);
  const workflowOrderId = useDemoStore((state) => state.workflowOrderId);
  const stopOrderWorkflow = useDemoStore((state) => state.stopOrderWorkflow);
  const salesOrders = useSalesOrderStore((state) => state.salesOrders);
  const lcCases = useLCStore((state) => state.lcCases);
  const acknowledgements = useAcknowledgementStore((state) => state.acknowledgements);
  const shipments = useShipmentStore((state) => state.shipments);

  const sidebarGroups = sidebarRoutesByFlow(currentRole);
  const commandTargets = mockService.getCommandTargets(currentRole);
  const currentTitle = routeLabelForPath(location.pathname);
  const isOrderContextPath = useMemo(
    () =>
      /^\/(orders|vendor-po|vendor-payments|proforma-invoices|payments|lc|acknowledgements|fulfilment|shipments|vessel-tracker|documents|commercial-invoices|archive|audit)(\/|$)/.test(
        location.pathname,
      ),
    [location.pathname],
  );
  const orderIdFromQuery = useMemo(
    () => new URLSearchParams(location.search).get("orderId") ?? undefined,
    [location.search],
  );
  const orderIdFromPath = useMemo(() => {
    const orderMatch = location.pathname.match(/^\/orders\/([^/]+)$/);
    if (orderMatch?.[1]) {
      return decodeURIComponent(orderMatch[1]);
    }
    const fulfilmentMatch = location.pathname.match(/^\/fulfilment\/([^/]+)$/);
    if (fulfilmentMatch?.[1]) {
      return decodeURIComponent(fulfilmentMatch[1]);
    }
    return undefined;
  }, [location.pathname]);
  const activeOrder = useMemo(() => {
    const candidate = orderIdFromQuery ?? orderIdFromPath ?? (workflowModeEnabled ? workflowOrderId : undefined);
    if (!candidate) {
      return undefined;
    }
    const normalizedCandidate = candidate.toLowerCase();
    return salesOrders.find(
      (order) => order.id.toLowerCase() === normalizedCandidate || order.orderNo.toLowerCase() === normalizedCandidate,
    );
  }, [orderIdFromPath, orderIdFromQuery, salesOrders, workflowModeEnabled, workflowOrderId]);
  const showOrderTimeline = workflowModeEnabled && Boolean(activeOrder) && isOrderContextPath;
  const sidebarTargetByPath = useMemo(() => {
    const map = new Map<string, string>();
    if (!showOrderTimeline || !activeOrder) {
      return map;
    }

    const appendOrderContext = (path: string) =>
      `${path}${path.includes("?") ? "&" : "?"}orderId=${encodeURIComponent(activeOrder.id)}`;
    const latestShipmentForOrder = shipments
      .filter((shipment) => shipment.orderId === activeOrder.id)
      .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))[0];
    const lcCaseForOrder =
      lcCases.find((lcCase) => lcCase.orderId === activeOrder.id) ??
      (activeOrder.paymentId ? lcCases.find((lcCase) => lcCase.paymentId === activeOrder.paymentId) : undefined) ??
      lcCases.find((lcCase) => lcCase.piId === activeOrder.piId);
    const acknowledgementForOrder =
      (activeOrder.paymentId
        ? acknowledgements.find((acknowledgement) => acknowledgement.paymentId === activeOrder.paymentId)
        : undefined) ?? acknowledgements.find((acknowledgement) => acknowledgement.piId === activeOrder.piId);

    map.set("/orders", appendOrderContext(`/orders/${activeOrder.id}`));
    map.set("/vendor-po", appendOrderContext(`/vendor-po?orderId=${encodeURIComponent(activeOrder.id)}`));
    map.set("/vendor-payments", appendOrderContext(`/vendor-payments?orderId=${encodeURIComponent(activeOrder.id)}`));
    map.set("/proforma-invoices", appendOrderContext(`/proforma-invoices/${activeOrder.piId}`));
    map.set(
      "/payments",
      activeOrder.paymentId
        ? appendOrderContext(`/payments/${activeOrder.paymentId}`)
        : appendOrderContext(`/payments?piId=${encodeURIComponent(activeOrder.piId)}`),
    );
    map.set(
      "/lc",
      lcCaseForOrder
        ? appendOrderContext(`/lc/${lcCaseForOrder.id}`)
        : activeOrder.paymentId
          ? appendOrderContext(`/lc?paymentId=${encodeURIComponent(activeOrder.paymentId)}`)
          : appendOrderContext("/lc"),
    );
    map.set(
      "/acknowledgements",
      acknowledgementForOrder
        ? appendOrderContext(`/acknowledgements/${acknowledgementForOrder.id}`)
        : activeOrder.paymentId
          ? appendOrderContext(`/acknowledgements?paymentId=${encodeURIComponent(activeOrder.paymentId)}`)
          : appendOrderContext("/acknowledgements"),
    );
    map.set("/fulfilment", appendOrderContext(`/fulfilment/${activeOrder.id}`));
    map.set(
      "/shipments",
      latestShipmentForOrder
        ? appendOrderContext(`/shipments/${latestShipmentForOrder.id}`)
        : `/shipments/new?orderId=${encodeURIComponent(activeOrder.id)}`,
    );
    map.set(
      "/vessel-tracker",
      latestShipmentForOrder
        ? appendOrderContext(`/vessel-tracker?shipmentId=${encodeURIComponent(latestShipmentForOrder.id)}`)
        : appendOrderContext("/vessel-tracker"),
    );
    map.set(
      "/documents",
      latestShipmentForOrder
        ? appendOrderContext(`/documents/${latestShipmentForOrder.id}`)
        : appendOrderContext("/documents"),
    );
    map.set("/commercial-invoices", appendOrderContext("/commercial-invoices"));
    map.set("/archive", appendOrderContext("/archive"));
    map.set("/audit/sales", appendOrderContext("/audit/sales"));
    map.set("/audit/finance", appendOrderContext("/audit/finance"));
    map.set("/audit/documentation", appendOrderContext("/audit/documentation"));

    return map;
  }, [acknowledgements, activeOrder, lcCases, shipments, showOrderTimeline]);
  const resolveSidebarTarget = (path: string) => sidebarTargetByPath.get(path) ?? path;
  const visibleSidebarGroups = useMemo(
    () =>
      showOrderTimeline
        ? sidebarGroups.filter((group) => group.id === "orders" || group.progression)
        : sidebarGroups,
    [showOrderTimeline, sidebarGroups],
  );
  const isRouteActive = (path: string) =>
    location.pathname === path || (location.pathname.startsWith(path + "/") && path !== "/dashboard");
  const flowGroups = showOrderTimeline ? visibleSidebarGroups.filter((group) => group.progression) : [];
  const activeFlowGroupIndex = flowGroups.findIndex((group) => group.routes.some((route) => isRouteActive(route.path)));
  const flowIndexByGroupId = new Map(flowGroups.map((group, index) => [group.id, index] as const));

  useEffect(() => {
    const handleKeydown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen(true);
      }
      if (event.key === "Escape") {
        setCommandOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeydown);
    return () => window.removeEventListener("keydown", handleKeydown);
  }, [setCommandOpen]);

  return (
    <div className="flex min-h-screen text-slate-900">
      <aside
        className={cn(
          "sticky top-0 flex h-screen shrink-0 flex-col border-r border-slate-200 bg-slate-900 text-slate-100 transition-all",
          sidebarCollapsed ? "w-[88px]" : "w-[280px]",
        )}
      >
        <div className="flex items-center justify-between border-b border-slate-700 px-4 py-4">
          <div className={cn("flex items-center gap-2", sidebarCollapsed && "justify-center")}>
            <span className="rounded bg-cyan-400/20 p-1.5 text-cyan-300">
              <LayoutDashboard className="h-4 w-4" />
            </span>
            {!sidebarCollapsed ? (
              <div>
                <p className="text-sm font-semibold">ERP</p>
              </div>
            ) : null}
          </div>
          <button
            className="rounded p-1 text-slate-300 hover:bg-slate-700 hover:text-white"
            onClick={toggleSidebar}
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
        <nav className="sidebar-scroll flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
          {visibleSidebarGroups.map((group) => {
            const flowIndex = flowIndexByGroupId.get(group.id);
            const showFlowRailForGroup = showOrderTimeline && flowIndex !== undefined;
            const flowState: "idle" | "complete" | "current" | "upcoming" =
              flowIndex === undefined || activeFlowGroupIndex === -1
                ? "idle"
                : flowIndex < activeFlowGroupIndex
                  ? "complete"
                  : flowIndex === activeFlowGroupIndex
                    ? "current"
                    : "upcoming";
            return (
              <div
                key={group.id}
                className={cn("relative space-y-0.5", !sidebarCollapsed && showFlowRailForGroup && "pl-6")}
              >
                {showFlowRailForGroup && flowIndex < flowGroups.length - 1 ? (
                  <span
                    className={cn(
                      "pointer-events-none absolute bottom-[-10px] left-3 top-4 z-0 w-px",
                      flowState === "complete" && "bg-emerald-500/45",
                      flowState === "current" && "bg-cyan-400/45",
                      (flowState === "upcoming" || flowState === "idle") && "bg-slate-600/70",
                    )}
                    aria-hidden="true"
                  />
                ) : null}
                {!sidebarCollapsed && showFlowRailForGroup ? (
                  <span
                    className={cn(
                      "pointer-events-none absolute left-1.5 top-2 z-10 inline-flex h-3 w-3 shrink-0 items-center justify-center rounded-full border",
                      flowState === "complete" && "border-emerald-400 bg-emerald-400 text-slate-950",
                      flowState === "current" && "border-cyan-300 bg-cyan-500/15 text-cyan-300",
                      (flowState === "upcoming" || flowState === "idle") && "border-slate-500 text-transparent",
                    )}
                    aria-hidden="true"
                  >
                    {flowState === "complete" ? (
                      <Check className="h-2.5 w-2.5" />
                    ) : flowState === "current" ? (
                      <span className="h-1 w-1 rounded-full bg-cyan-300" />
                    ) : (
                      <span className="h-1 w-1 rounded-full bg-slate-500" />
                    )}
                  </span>
                ) : null}
                {group.routes.map((route) => {
                  const active = isRouteActive(route.path);
                  return (
                    <Link
                      key={route.path}
                      to={resolveSidebarTarget(route.path)}
                      className={cn(
                        "flex h-9 items-center rounded-lg px-2 text-sm transition",
                        active ? "bg-cyan-500/20 text-cyan-200" : "text-slate-200 hover:bg-slate-800",
                      )}
                      title={route.title}
                    >
                      {sidebarCollapsed ? (
                        route.title.slice(0, 1)
                      ) : (
                        <span className="truncate">{route.title}</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>
      </aside>
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Home / {currentTitle}</p>
              <p className="text-lg font-semibold text-slate-900">{roleMeta[currentRole].dashboardLabel}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {workflowModeEnabled ? (
                <button
                  className="inline-flex items-center rounded-lg border border-cyan-300 bg-cyan-50 px-3 py-2 text-sm font-medium text-cyan-800 hover:bg-cyan-100"
                  onClick={stopOrderWorkflow}
                >
                  Exit Workflow View
                </button>
              ) : null}
              <button
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                onClick={() => setCommandOpen(true)}
              >
                <Search className="h-4 w-4" />
                Command Search
                <span className="rounded border border-slate-300 px-1.5 text-xs text-slate-500">Ctrl+K</span>
              </button>
              <select
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800"
                value={currentRole}
                onChange={(event) => setRole(event.target.value as (typeof allRoles)[number])}
              >
                {allRoles.map((role) => (
                  <option key={role} value={role}>
                    {roleMeta[role].label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </header>
        <main className="min-w-0 flex-1 p-4 sm:p-5">
          <Outlet />
        </main>
      </div>
      <CommandSearch open={commandOpen} routes={commandTargets} onOpenChange={setCommandOpen} />
    </div>
  );
}
