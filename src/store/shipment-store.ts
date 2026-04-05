import { shallow } from "zustand/shallow";
import { createWithEqualityFn } from "zustand/traditional";
import { persist } from "zustand/middleware";

import { seedShipments } from "../data/fixtures/shipments";
import type { Shipment, ShipmentMode, ShipmentStatus, ShipmentType } from "../types/domain";

const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
const nowString = () => new Date().toISOString().slice(0, 16).replace("T", " ");

const shipmentStatusFlow: ShipmentStatus[] = ["Packed", "Dispatched", "In Transit", "Delivered", "Closed"];

function nextShipmentNo(shipments: Shipment[]) {
  const currentMax = shipments.reduce((max, shipment) => {
    const num = Number(shipment.shipmentNo.split("-").pop() ?? "0");
    return Number.isNaN(num) ? max : Math.max(max, num);
  }, 0);
  return `SHP-2026-${String(currentMax + 1).padStart(3, "0")}`;
}

function milestoneForStatus(status: ShipmentStatus, actorId: string, note?: string) {
  const messages: Record<ShipmentStatus, string> = {
    Packed: "Shipment pack is complete and ready for dispatch handoff.",
    Dispatched: "Shipment departed origin and is with assigned logistics partner.",
    "In Transit": "Shipment movement update received from partner.",
    Delivered: "Delivery confirmed at destination.",
    Closed: "Shipment execution closed after completion checks.",
  };
  return {
    id: makeId("shp-mil"),
    status,
    title: status,
    description: note?.trim() || messages[status],
    timestamp: nowString(),
    actorId,
  };
}

interface CreateShipmentInput {
  orderId: string;
  partialOrFull: ShipmentType;
  shipmentQty: number;
  partner: string;
  mode: ShipmentMode;
  containerNo?: string;
  awbNo?: string;
  blNo?: string;
  etd: string;
  eta: string;
  notes?: string;
  createdBy: string;
}

interface ShipmentStoreState {
  shipments: Shipment[];
  createShipment: (input: CreateShipmentInput) => Shipment;
  updateShipment: (shipmentId: string, patch: Partial<Shipment>, actorId: string) => void;
  addTrackingIds: (
    shipmentId: string,
    identifiers: { containerNo?: string; awbNo?: string; blNo?: string },
    actorId: string,
  ) => void;
  updateShipmentStatus: (shipmentId: string, status: ShipmentStatus, actorId: string, note?: string) => void;
  advanceShipmentStatus: (shipmentId: string, actorId: string) => void;
  setLiveTracking: (shipmentId: string, enabled: boolean, actorId: string) => void;
  recordTrackingSync: (shipmentId: string, actorId: string) => void;
}

export const useShipmentStore = createWithEqualityFn<ShipmentStoreState>()(
  persist(
    (set, get) => ({
      shipments: seedShipments,
      createShipment: (input) => {
        const shipmentNo = nextShipmentNo(get().shipments);
        const shipment: Shipment = {
          id: shipmentNo,
          shipmentNo,
          orderId: input.orderId,
          partialOrFull: input.partialOrFull,
          shipmentQty: input.shipmentQty,
          partner: input.partner,
          mode: input.mode,
          containerNo: input.containerNo || undefined,
          awbNo: input.awbNo || undefined,
          blNo: input.blNo || undefined,
          etd: input.etd,
          eta: input.eta,
          status: "Packed",
          milestoneLog: [
            {
              id: makeId("shp-mil"),
              status: "Packed",
              title: "Shipment created",
              description: `${input.partialOrFull} shipment created and marked packed.`,
              timestamp: nowString(),
              actorId: input.createdBy,
            },
          ],
          liveTrackingEnabled: false,
          lastSyncedAt: nowString(),
          notes: input.notes,
          createdBy: input.createdBy,
          updatedAt: nowString(),
        };

        set((state) => ({
          shipments: [shipment, ...state.shipments],
        }));

        return shipment;
      },
      updateShipment: (shipmentId, patch, actorId) => {
        set((state) => ({
          shipments: state.shipments.map((shipment) => {
            if (shipment.id !== shipmentId) {
              return shipment;
            }
            return {
              ...shipment,
              ...patch,
              updatedAt: nowString(),
              milestoneLog: [
                {
                  id: makeId("shp-mil"),
                  status: shipment.status,
                  title: "Shipment details updated",
                  description: "Core shipment details were edited.",
                  timestamp: nowString(),
                  actorId,
                },
                ...shipment.milestoneLog,
              ],
            };
          }),
        }));
      },
      addTrackingIds: (shipmentId, identifiers, actorId) => {
        set((state) => ({
          shipments: state.shipments.map((shipment) => {
            if (shipment.id !== shipmentId) {
              return shipment;
            }
            return {
              ...shipment,
              ...identifiers,
              updatedAt: nowString(),
              milestoneLog: [
                {
                  id: makeId("shp-mil"),
                  status: shipment.status,
                  title: "Tracking identifiers updated",
                  description: "Container/AWB/BL details were updated.",
                  timestamp: nowString(),
                  actorId,
                },
                ...shipment.milestoneLog,
              ],
            };
          }),
        }));
      },
      updateShipmentStatus: (shipmentId, status, actorId, note) => {
        set((state) => ({
          shipments: state.shipments.map((shipment) => {
            if (shipment.id !== shipmentId) {
              return shipment;
            }
            return {
              ...shipment,
              status,
              updatedAt: nowString(),
              milestoneLog: [milestoneForStatus(status, actorId, note), ...shipment.milestoneLog],
            };
          }),
        }));
      },
      advanceShipmentStatus: (shipmentId, actorId) => {
        const shipment = get().shipments.find((item) => item.id === shipmentId);
        if (!shipment) {
          return;
        }
        const currentIndex = shipmentStatusFlow.indexOf(shipment.status);
        const nextStatus = shipmentStatusFlow[Math.min(currentIndex + 1, shipmentStatusFlow.length - 1)];
        get().updateShipmentStatus(shipmentId, nextStatus, actorId);
      },
      setLiveTracking: (shipmentId, enabled, actorId) => {
        set((state) => ({
          shipments: state.shipments.map((shipment) => {
            if (shipment.id !== shipmentId) {
              return shipment;
            }
            return {
              ...shipment,
              liveTrackingEnabled: enabled,
              lastSyncedAt: nowString(),
              updatedAt: nowString(),
              milestoneLog: [
                {
                  id: makeId("shp-mil"),
                  status: shipment.status,
                  title: enabled ? "Live tracking enabled" : "Live tracking disabled",
                  description: enabled
                    ? "Mock partner sync is now active."
                    : "Mock partner sync has been paused.",
                  timestamp: nowString(),
                  actorId,
                },
                ...shipment.milestoneLog,
              ],
            };
          }),
        }));
      },
      recordTrackingSync: (shipmentId, actorId) => {
        set((state) => ({
          shipments: state.shipments.map((shipment) => {
            if (shipment.id !== shipmentId) {
              return shipment;
            }
            return {
              ...shipment,
              lastSyncedAt: nowString(),
              updatedAt: nowString(),
              milestoneLog: [
                {
                  id: makeId("shp-mil"),
                  status: shipment.status,
                  title: "Tracking sync refreshed",
                  description: "Latest movement data fetched from mock partner feed.",
                  timestamp: nowString(),
                  actorId,
                },
                ...shipment.milestoneLog,
              ],
            };
          }),
        }));
      },
    }),
    {
      name: "erp-demo-shipment-store",
    },
  ),
  shallow,
);


