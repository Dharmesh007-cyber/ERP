import { shallow } from "zustand/shallow";
import { createWithEqualityFn } from "zustand/traditional";
import { persist } from "zustand/middleware";

import {
  seedArchiveAuditEvents,
  seedArchiveItems,
  seedShipmentDocumentActivities,
  seedShipmentDocuments,
} from "../data/fixtures/documents-archive";
import type {
  ArchiveAuditEvent,
  ArchiveItem,
  ShipmentDocument,
  ShipmentDocumentActivity,
  ShipmentDocumentDistributionStatus,
} from "../types/domain";

export const requiredShipmentDocTypes = [
  "Commercial Invoice",
  "Packing List",
  "Bill of Lading",
  "Certificate of Origin",
  "Insurance Certificate",
];

export type DocumentDistributionTarget = "Customer" | "Forwarder" | "Internal";

const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
const nowString = () => new Date().toISOString().slice(0, 16).replace("T", " ");
const currentYear = () => String(new Date().getFullYear());

function distributionStatusForTarget(target: DocumentDistributionTarget): ShipmentDocumentDistributionStatus {
  if (target === "Customer") {
    return "Sent to Customer";
  }
  if (target === "Forwarder") {
    return "Sent to Forwarder";
  }
  return "Internal Shared";
}

function latestDocByTypeMap(documents: ShipmentDocument[], shipmentId: string) {
  const map = new Map<string, ShipmentDocument>();
  documents
    .filter((document) => document.shipmentId === shipmentId)
    .forEach((document) => {
      const current = map.get(document.docType);
      if (!current || document.version > current.version) {
        map.set(document.docType, document);
      }
    });
  return map;
}

interface EnsureArchiveInput {
  shipmentId: string;
  shipmentNo: string;
  orderNo: string;
  customer: string;
  sourceRoute?: string;
  references?: string[];
  actorId: string;
}

interface DocumentArchiveStoreState {
  shipmentDocuments: ShipmentDocument[];
  shipmentDocumentActivities: ShipmentDocumentActivity[];
  archiveItems: ArchiveItem[];
  archiveAuditEvents: ArchiveAuditEvent[];
  uploadDocument: (shipmentId: string, docType: string, fileName: string, actorId: string) => ShipmentDocument;
  markReadyForApproval: (shipmentId: string, docType: string, actorId: string) => void;
  approveDocument: (shipmentId: string, docType: string, actorId: string) => void;
  sendDocument: (
    shipmentId: string,
    docType: string,
    target: DocumentDistributionTarget,
    actorId: string,
    recipients?: string[],
  ) => void;
  approveShipmentPack: (shipmentId: string, actorId: string) => void;
  sendShipmentPack: (
    shipmentId: string,
    target: DocumentDistributionTarget,
    actorId: string,
    recipients?: string[],
  ) => void;
  ensureArchiveItemForShipment: (input: EnsureArchiveInput) => ArchiveItem;
  addArchiveAuditEvent: (archiveItemId: string, title: string, description: string, actorId: string) => void;
}

export const useDocumentArchiveStore = createWithEqualityFn<DocumentArchiveStoreState>()(
  persist(
    (set, get) => ({
      shipmentDocuments: seedShipmentDocuments,
      shipmentDocumentActivities: seedShipmentDocumentActivities,
      archiveItems: seedArchiveItems,
      archiveAuditEvents: seedArchiveAuditEvents,
      uploadDocument: (shipmentId, docType, fileName, actorId) => {
        const latestByType = latestDocByTypeMap(get().shipmentDocuments, shipmentId);
        const current = latestByType.get(docType);
        const nextVersion = (current?.version ?? 0) + 1;
        const nextDocument: ShipmentDocument = {
          id: makeId("doc"),
          shipmentId,
          docType,
          version: nextVersion,
          approvalStatus: "Draft",
          uploadedBy: actorId,
          uploadedAt: nowString(),
          recipients: [],
          distributionStatus: "Not Sent",
          fileName,
        };

        set((state) => ({
          shipmentDocuments: [nextDocument, ...state.shipmentDocuments],
          shipmentDocumentActivities: [
            {
              id: makeId("doc-act"),
              shipmentId,
              documentId: nextDocument.id,
              title: "Document uploaded",
              description: `${docType} v${nextVersion} uploaded as draft.`,
              timestamp: nowString(),
              actorId,
            },
            ...state.shipmentDocumentActivities,
          ],
        }));

        return nextDocument;
      },
      markReadyForApproval: (shipmentId, docType, actorId) => {
        const latest = latestDocByTypeMap(get().shipmentDocuments, shipmentId).get(docType);
        if (!latest) {
          return;
        }

        set((state) => ({
          shipmentDocuments: state.shipmentDocuments.map((document) =>
            document.id === latest.id ? { ...document, approvalStatus: "Ready for Approval" } : document,
          ),
          shipmentDocumentActivities: [
            {
              id: makeId("doc-act"),
              shipmentId,
              documentId: latest.id,
              title: "Marked ready for approval",
              description: `${docType} v${latest.version} is now pending approval.`,
              timestamp: nowString(),
              actorId,
            },
            ...state.shipmentDocumentActivities,
          ],
        }));
      },
      approveDocument: (shipmentId, docType, actorId) => {
        const latest = latestDocByTypeMap(get().shipmentDocuments, shipmentId).get(docType);
        if (!latest) {
          return;
        }

        set((state) => ({
          shipmentDocuments: state.shipmentDocuments.map((document) =>
            document.id === latest.id ? { ...document, approvalStatus: "Approved" } : document,
          ),
          shipmentDocumentActivities: [
            {
              id: makeId("doc-act"),
              shipmentId,
              documentId: latest.id,
              title: "Document approved",
              description: `${docType} v${latest.version} approved for dispatch.`,
              timestamp: nowString(),
              actorId,
            },
            ...state.shipmentDocumentActivities,
          ],
        }));
      },
      sendDocument: (shipmentId, docType, target, actorId, recipients = []) => {
        const latest = latestDocByTypeMap(get().shipmentDocuments, shipmentId).get(docType);
        if (!latest) {
          return;
        }
        const distributionStatus = distributionStatusForTarget(target);

        set((state) => ({
          shipmentDocuments: state.shipmentDocuments.map((document) =>
            document.id === latest.id
              ? {
                  ...document,
                  distributionStatus,
                  recipients: Array.from(new Set([...document.recipients, ...recipients])),
                }
              : document,
          ),
          shipmentDocumentActivities: [
            {
              id: makeId("doc-act"),
              shipmentId,
              documentId: latest.id,
              title: "Document distributed",
              description: `${docType} v${latest.version} sent to ${target.toLowerCase()}.`,
              timestamp: nowString(),
              actorId,
            },
            ...state.shipmentDocumentActivities,
          ],
        }));
      },
      approveShipmentPack: (shipmentId, actorId) => {
        const latestByType = latestDocByTypeMap(get().shipmentDocuments, shipmentId);
        const targetIds = Array.from(latestByType.values()).map((document) => document.id);

        set((state) => ({
          shipmentDocuments: state.shipmentDocuments.map((document) =>
            targetIds.includes(document.id)
              ? {
                  ...document,
                  approvalStatus: "Approved",
                }
              : document,
          ),
          shipmentDocumentActivities: [
            {
              id: makeId("doc-act"),
              shipmentId,
              title: "Document pack approved",
              description: "All uploaded latest document versions were approved.",
              timestamp: nowString(),
              actorId,
            },
            ...state.shipmentDocumentActivities,
          ],
        }));
      },
      sendShipmentPack: (shipmentId, target, actorId, recipients = []) => {
        const latestByType = latestDocByTypeMap(get().shipmentDocuments, shipmentId);
        const targetIds = Array.from(latestByType.values())
          .filter((document) => document.approvalStatus === "Approved")
          .map((document) => document.id);
        const distributionStatus = distributionStatusForTarget(target);

        set((state) => ({
          shipmentDocuments: state.shipmentDocuments.map((document) =>
            targetIds.includes(document.id)
              ? {
                  ...document,
                  distributionStatus,
                  recipients: Array.from(new Set([...document.recipients, ...recipients])),
                }
              : document,
          ),
          shipmentDocumentActivities: [
            {
              id: makeId("doc-act"),
              shipmentId,
              title: "Document pack distributed",
              description: `Approved documents sent to ${target.toLowerCase()}.`,
              timestamp: nowString(),
              actorId,
            },
            ...state.shipmentDocumentActivities,
          ],
        }));
      },
      ensureArchiveItemForShipment: (input) => {
        const existing = get().archiveItems.find(
          (item) => item.entityType === "Shipment Document" && item.entityId === input.shipmentId,
        );
        const references = Array.from(
          new Set([input.shipmentNo, input.orderNo, ...(input.references ?? [])].filter(Boolean)),
        );

        if (existing) {
          const refreshed: ArchiveItem = {
            ...existing,
            customer: input.customer,
            orderNo: input.orderNo,
            shipmentNo: input.shipmentNo,
            searchableRefs: Array.from(new Set([...existing.searchableRefs, ...references])),
            path: `${input.customer}/${existing.year}/${input.orderNo}/${input.shipmentNo}`,
            sourceRoute: input.sourceRoute ?? existing.sourceRoute,
            updatedBy: input.actorId,
            updatedAt: nowString(),
          };

          set((state) => ({
            archiveItems: state.archiveItems.map((item) => (item.id === existing.id ? refreshed : item)),
            archiveAuditEvents: [
              {
                id: makeId("arc-act"),
                archiveItemId: existing.id,
                title: "Archive item refreshed",
                description: "Archive metadata updated from latest document pack activity.",
                timestamp: nowString(),
                actorId: input.actorId,
              },
              ...state.archiveAuditEvents,
            ],
          }));

          return refreshed;
        }

        const created: ArchiveItem = {
          id: makeId("arc"),
          entityType: "Shipment Document",
          entityId: input.shipmentId,
          reference: `ARC-${input.shipmentNo}`,
          customer: input.customer,
          year: currentYear(),
          orderNo: input.orderNo,
          shipmentNo: input.shipmentNo,
          searchableRefs: references,
          path: `${input.customer}/${currentYear()}/${input.orderNo}/${input.shipmentNo}`,
          sourceRoute: input.sourceRoute ?? `/shipments/${input.shipmentId}`,
          updatedBy: input.actorId,
          updatedAt: nowString(),
        };

        set((state) => ({
          archiveItems: [created, ...state.archiveItems],
          archiveAuditEvents: [
            {
              id: makeId("arc-act"),
              archiveItemId: created.id,
              title: "Archive item created",
              description: "Shipment document pack archived for audit traceability.",
              timestamp: nowString(),
              actorId: input.actorId,
            },
            ...state.archiveAuditEvents,
          ],
        }));

        return created;
      },
      addArchiveAuditEvent: (archiveItemId, title, description, actorId) => {
        set((state) => ({
          archiveAuditEvents: [
            {
              id: makeId("arc-act"),
              archiveItemId,
              title,
              description,
              timestamp: nowString(),
              actorId,
            },
            ...state.archiveAuditEvents,
          ],
        }));
      },
    }),
    {
      name: "erp-demo-document-archive-store",
    },
  ),
  shallow,
);


