interface NextStageLinkCardProps {
  itemId: string;
  onClick: () => void;
  label?: string;
}

export function NextStageLinkCard({ itemId, onClick, label = "Next Item" }: NextStageLinkCardProps) {
  return (
    <button
      className="inline-flex min-w-[118px] flex-col rounded-md border border-cyan-200 bg-cyan-50 px-2 py-1 text-left transition hover:bg-cyan-100"
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      title={itemId}
      aria-label={itemId}
    >
      <span className="text-[10px] font-semibold uppercase tracking-wide text-cyan-700">{label}</span>
      <span className="text-xs font-semibold text-cyan-950">{itemId}</span>
    </button>
  );
}
