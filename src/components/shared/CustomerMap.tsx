import { useEffect, useMemo } from "react";

import L, { type LatLngExpression, type PointExpression } from "leaflet";
import { ExternalLink } from "lucide-react";
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";

import type { Customer } from "../../types/domain";

interface CustomerMapProps {
  customers: Customer[];
  selectedCustomerId?: string;
  onSelectCustomer?: (customerId: string) => void;
  onOpenCustomer?: (customerId: string) => void;
  onVisibleCustomerIdsChange?: (customerIds: string[]) => void;
}

interface MappedCustomer {
  customer: Customer;
  coordinates: [number, number];
}

const INDIA_CENTER: [number, number] = [22.9734, 78.6569];
const DEFAULT_ZOOM = 4;

const countryCenters: Record<string, [number, number]> = {
  india: [22.9734, 78.6569],
  uae: [24.4539, 54.3773],
  usa: [39.8283, -98.5795],
  germany: [51.1657, 10.4515],
  bangladesh: [23.685, 90.3563],
};

const statusColors: Record<Customer["status"], string> = {
  Draft: "#64748b",
  Active: "#059669",
  "On Hold": "#ea580c",
  "Compliance Review": "#2563eb",
};

const pinAnchor: PointExpression = [9, 26];

function hashValue(value: string) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
}

function resolveCoordinates(customer: Customer): [number, number] {
  const normalizedCountry = customer.country.trim().toLowerCase();
  const fallbackCenter = countryCenters[normalizedCountry] ?? INDIA_CENTER;
  const jitterSeed = hashValue(`${customer.id}-${customer.code}`);
  const jitterScale = normalizedCountry === "india" ? 0.8 : 1.1;
  const latJitter = (((jitterSeed % 101) - 50) / 100) * jitterScale;
  const lngJitter = ((((Math.floor(jitterSeed / 101) % 101) - 50) / 100) * jitterScale) * 1.15;

  return [fallbackCenter[0] + latJitter, fallbackCenter[1] + lngJitter];
}

function buildPinIcon(customerStatus: Customer["status"], active: boolean) {
  const fill = statusColors[customerStatus];
  const border = active ? "#0f172a" : "#ffffff";
  const ring = active ? "0 0 0 2px rgba(15, 23, 42, 0.2)" : "0 1px 4px rgba(15, 23, 42, 0.18)";

  return L.divIcon({
    className: "customer-map-pin",
    iconAnchor: pinAnchor,
    popupAnchor: [0, -22],
    html: `<span style="display:inline-flex;flex-direction:column;align-items:center;pointer-events:none;">
      <span style="width:16px;height:16px;border-radius:9999px;background:${fill};border:2px solid ${border};box-shadow:${ring};"></span>
      <span style="width:3px;height:8px;background:${fill};border-radius:0 0 2px 2px;transform:translateY(-1px);"></span>
    </span>`,
  });
}

function MapViewportController({ points }: { points: [number, number][] }) {
  const map = useMap();

  useEffect(() => {
    if (!points.length) {
      map.setView(INDIA_CENTER as LatLngExpression, DEFAULT_ZOOM);
      return;
    }

    const bounds = L.latLngBounds(points.map((point) => L.latLng(point[0], point[1])));
    map.fitBounds(bounds.pad(0.35), { maxZoom: 6 });
  }, [map, points]);

  return null;
}

function MapBoundsReporter({
  mappedCustomers,
  onVisibleCustomerIdsChange,
}: {
  mappedCustomers: MappedCustomer[];
  onVisibleCustomerIdsChange?: (customerIds: string[]) => void;
}) {
  const map = useMapEvents({});

  useEffect(() => {
    if (!onVisibleCustomerIdsChange) {
      return;
    }

    const reportVisiblePins = () => {
      const bounds = map.getBounds();
      const visibleIds = mappedCustomers
        .filter((entry) => bounds.contains(L.latLng(entry.coordinates[0], entry.coordinates[1])))
        .map((entry) => entry.customer.id);
      onVisibleCustomerIdsChange(visibleIds);
    };

    reportVisiblePins();
    map.on("moveend zoomend resize", reportVisiblePins);

    return () => {
      map.off("moveend zoomend resize", reportVisiblePins);
    };
  }, [map, mappedCustomers, onVisibleCustomerIdsChange]);

  return null;
}

export function CustomerMap({
  customers,
  selectedCustomerId,
  onSelectCustomer,
  onOpenCustomer,
  onVisibleCustomerIdsChange,
}: CustomerMapProps) {
  const mappedCustomers = useMemo<MappedCustomer[]>(
    () => customers.map((customer) => ({ customer, coordinates: resolveCoordinates(customer) })),
    [customers],
  );

  const focusPoints = useMemo<[number, number][]>(() => {
    if (!mappedCustomers.length) {
      return [];
    }

    const indiaPoints = mappedCustomers
      .filter((entry) => entry.customer.country.trim().toLowerCase() === "india")
      .map((entry) => entry.coordinates);

    return indiaPoints.length ? indiaPoints : mappedCustomers.map((entry) => entry.coordinates);
  }, [mappedCustomers]);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-panel">
      <MapContainer
        center={INDIA_CENTER as LatLngExpression}
        zoom={DEFAULT_ZOOM}
        className="h-[340px] w-full md:h-[390px]"
        scrollWheelZoom
      >
        <MapViewportController points={focusPoints} />
        <MapBoundsReporter mappedCustomers={mappedCustomers} onVisibleCustomerIdsChange={onVisibleCustomerIdsChange} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {mappedCustomers.map(({ customer, coordinates }) => {
          const active = customer.id === selectedCustomerId;
          const ownerLabel = customer.contactInfo.primaryName || "Primary contact not set";

          return (
            <Marker
              key={customer.id}
              position={coordinates}
              icon={buildPinIcon(customer.status, active)}
              eventHandlers={{
                click: () => onSelectCustomer?.(customer.id),
              }}
            >
              <Popup>
                <div className="space-y-2 text-xs text-slate-700">
                  <p className="text-sm font-semibold text-slate-900">{customer.displayName}</p>
                  <p>{customer.code}</p>
                  <p>
                    {customer.country} | {customer.status}
                  </p>
                  <p>{ownerLabel}</p>
                  <div className="flex pt-1">
                    <button
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-white hover:bg-slate-800"
                      onClick={() => onOpenCustomer?.(customer.id)}
                      type="button"
                      title={`Open ${customer.displayName}`}
                      aria-label={`Open ${customer.displayName}`}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 px-3 py-2 text-xs text-slate-600">
        <span className="font-medium text-slate-700">Pin Legend:</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Active
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-600" /> Compliance Review
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-orange-600" /> On Hold
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-500" /> Draft
        </span>
      </div>
    </div>
  );
}
