interface MilestoneTrackerProps {
  steps: string[];
  current: string;
}

export function MilestoneTracker({ steps, current }: MilestoneTrackerProps) {
  const currentIndex = steps.findIndex((step) => step === current);

  return (
    <div className="flex flex-wrap gap-1">
      {steps.map((step, index) => {
        const done = currentIndex >= 0 && index <= currentIndex;
        return (
          <span
            key={step}
            className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${
              done
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-slate-200 bg-slate-50 text-slate-500"
            }`}
          >
            {step}
          </span>
        );
      })}
    </div>
  );
}
