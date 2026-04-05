import { shallow } from "zustand/shallow";
import { createWithEqualityFn } from "zustand/traditional";
import { persist } from "zustand/middleware";

import type { DemoRole } from "../types/domain";

interface DemoStoreState {
  currentRole: DemoRole;
  sidebarCollapsed: boolean;
  commandOpen: boolean;
  workflowModeEnabled: boolean;
  workflowOrderId?: string;
  setRole: (role: DemoRole) => void;
  toggleSidebar: () => void;
  setCommandOpen: (open: boolean) => void;
  startOrderWorkflow: (orderId: string) => void;
  stopOrderWorkflow: () => void;
}

export const useDemoStore = createWithEqualityFn<DemoStoreState>()(
  persist(
    (set) => ({
      currentRole: "sales_manager",
      sidebarCollapsed: false,
      commandOpen: false,
      workflowModeEnabled: false,
      workflowOrderId: undefined,
      setRole: (role) => set({ currentRole: role }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setCommandOpen: (open) => set({ commandOpen: open }),
      startOrderWorkflow: (orderId) => set({ workflowModeEnabled: true, workflowOrderId: orderId }),
      stopOrderWorkflow: () => set({ workflowModeEnabled: false, workflowOrderId: undefined }),
    }),
    {
      name: "erp-demo-store",
      partialize: (state) => ({
        currentRole: state.currentRole,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    },
  ),
  shallow,
);


