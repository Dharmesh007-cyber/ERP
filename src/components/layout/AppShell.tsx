import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Check, ChevronLeft, ChevronRight, Search } from "lucide-react";

import { routeLabelForPath, sidebarRoutesByFlow } from "../../config/routes";
import { allRoles, roleMeta } from "../../config/roles";
import { sidebarNavIcon } from "../../lib/sidebar-nav-icons";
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
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const sidebarHoverClearRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearSidebarHoverTimer = () => {
    if (sidebarHoverClearRef.current) {
      clearTimeout(sidebarHoverClearRef.current);
      sidebarHoverClearRef.current = null;
    }
  };

  const handleSidebarPointerEnter = () => {
    clearSidebarHoverTimer();
    if (sidebarCollapsed) {
      setSidebarHovered(true);
    }
  };

  const handleSidebarPointerLeave = () => {
    clearSidebarHoverTimer();
    if (!sidebarCollapsed) {
      return;
    }
    sidebarHoverClearRef.current = setTimeout(() => {
      setSidebarHovered(false);
      sidebarHoverClearRef.current = null;
    }, 160);
  };

  useEffect(() => {
    return () => clearSidebarHoverTimer();
  }, []);

  useEffect(() => {
    if (!sidebarCollapsed) {
      setSidebarHovered(false);
    }
  }, [sidebarCollapsed]);

  const sidebarExpanded = !sidebarCollapsed || sidebarHovered;
  const sidebarWidthCss = sidebarExpanded ? "280px" : "80px";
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
    <div
      className="flex h-[100dvh] min-h-screen items-stretch overflow-hidden text-slate-900"
      style={{ ["--app-sidebar-width" as never]: sidebarWidthCss }}
    >
      <aside
        onPointerEnter={handleSidebarPointerEnter}
        onPointerLeave={handleSidebarPointerLeave}
        className={cn(
          "sticky top-0 flex min-h-0 shrink-0 flex-col self-stretch overflow-hidden border-r border-slate-200 bg-slate-900 text-slate-100 transition-[width,box-shadow] duration-200 ease-out",
          sidebarExpanded ? "w-[280px]" : "w-[80px]",
          "relative z-20",
          sidebarCollapsed && sidebarHovered && "z-50 shadow-2xl shadow-slate-950/50 ring-1 ring-cyan-500/15",
        )}
      >
        <div
          className={cn(
            "flex items-center border-b border-slate-700 py-3",
            sidebarExpanded ? "justify-between gap-2 px-3" : "flex-col gap-2 px-2",
          )}
        >
          <Link
            to="/dashboard"
            className={cn(
              "flex min-w-0 items-center rounded-lg outline-none ring-cyan-400/40 focus-visible:ring-2",
              sidebarExpanded ? "gap-2.5" : "flex-col gap-1",
            )}
            title="Dashboard"
          >
            <img
              src="/rm-mark.svg"
              alt=""
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded-lg"
            />
            {sidebarExpanded ? (
              <div className="min-w-0 leading-tight">
                <p className="truncate text-sm font-semibold tracking-tight text-white">RareMines</p>
                <p className="truncate text-[11px] font-medium uppercase tracking-wider text-cyan-200/75">
                  Trading ERP
                </p>
              </div>
            ) : null}
          </Link>
          <button
            type="button"
            className={cn(
              "shrink-0 rounded-lg p-1.5 text-slate-300 transition hover:bg-slate-700 hover:text-white",
              !sidebarExpanded && "mx-auto",
            )}
            onClick={toggleSidebar}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
        <nav className="sidebar-scroll min-h-0 flex-1 space-y-0.5 overflow-y-auto overflow-x-hidden px-2 py-3 sm:px-3">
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
                className={cn("relative space-y-0.5", sidebarExpanded && showFlowRailForGroup && "pl-6")}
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
                {sidebarExpanded && showFlowRailForGroup ? (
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
                  const NavIcon = sidebarNavIcon(route.path);
                  return (
                    <Link
                      key={route.path}
                      to={resolveSidebarTarget(route.path)}
                      className={cn(
                        "flex h-10 items-center rounded-lg text-sm transition",
                        sidebarExpanded ? "gap-3 px-2" : "justify-center px-0",
                        active ? "bg-cyan-500/20 text-cyan-200" : "text-slate-200 hover:bg-slate-800",
                      )}
                      title={route.title}
                    >
                      <NavIcon className="h-4 w-4 shrink-0 opacity-90" aria-hidden />
                      {sidebarExpanded ? <span className="min-w-0 flex-1 truncate">{route.title}</span> : null}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>
      </aside>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col self-stretch overflow-hidden">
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
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto p-4 sm:p-5">
          <Outlet />
        </main>
      </div>
      <CommandSearch open={commandOpen} routes={commandTargets} onOpenChange={setCommandOpen} />
    </div>
  );
}
