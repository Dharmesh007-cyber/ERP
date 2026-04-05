import type { TimelineEvent } from "../../types/domain";

interface ActivityTimelineProps {
  events: TimelineEvent[];
}

export function ActivityTimeline({ events }: ActivityTimelineProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Recent Activity</h2>
      <ol className="mt-3 space-y-3">
        {events.map((event) => (
          <li key={event.id} className="relative border-l border-slate-200 pl-3">
            <span className="absolute -left-1.5 top-1 h-2.5 w-2.5 rounded-full bg-slate-500" />
            <p className="text-sm font-medium text-slate-900">{event.title}</p>
            <p className="mt-1 text-sm text-slate-600">{event.description}</p>
            <p className="mt-1 text-xs text-slate-500">
              {event.timestamp} • {event.actor}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}


