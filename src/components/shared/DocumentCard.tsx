import type { ReactNode } from "react";

import { StatusBadge } from "./StatusBadge";
import type { ShipmentDocument } from "../../types/domain";

interface DocumentCardProps {
  document: ShipmentDocument;
  uploaderName: string;
  children?: ReactNode;
}

export function DocumentCard({ document, uploaderName, children }: DocumentCardProps) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{document.docType}</h3>
          <p className="text-xs text-slate-500">
            {document.fileName} - v{document.version}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={document.approvalStatus} />
          <StatusBadge status={document.distributionStatus} />
        </div>
      </div>

      <dl className="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
        <div>
          <dt className="text-xs uppercase tracking-wide text-slate-500">Uploaded By</dt>
          <dd>{uploaderName}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-slate-500">Uploaded At</dt>
          <dd>{document.uploadedAt}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs uppercase tracking-wide text-slate-500">Recipients</dt>
          <dd>{document.recipients.length ? document.recipients.join(", ") : "Not distributed yet"}</dd>
        </div>
      </dl>

      {children ? <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-200 pt-3">{children}</div> : null}
    </article>
  );
}


