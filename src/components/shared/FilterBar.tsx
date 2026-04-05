import { useState, type ChangeEvent } from "react";
import { Search, X } from "lucide-react";

interface FilterOption {
  label: string;
  value: string;
}

interface FilterControl {
  id: string;
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
}

interface FilterBarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  filters?: FilterControl[];
  compact?: boolean;
  collapsibleSearch?: boolean;
}

export function FilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search records",
  filters = [],
  compact = false,
  collapsibleSearch = false,
}: FilterBarProps) {
  const [showSearch, setShowSearch] = useState(!collapsibleSearch || Boolean(searchValue));

  const handleSearchChange = (event: ChangeEvent<HTMLInputElement>) => {
    onSearchChange(event.target.value);
  };

  return (
    <section className={`rounded-xl border border-slate-200 bg-white shadow-panel ${compact ? "px-2 py-1.5" : "px-3 py-2"}`}>
      <div className={`flex flex-wrap items-end ${compact ? "gap-2" : "gap-3"}`}>
        {collapsibleSearch && !showSearch ? (
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100"
            onClick={() => setShowSearch(true)}
            aria-label="Show search"
          >
            <Search className="h-4 w-4" />
          </button>
        ) : null}
        {showSearch ? (
        <label className={`${compact ? "min-w-[180px]" : "min-w-[220px]"} flex-1`}>
          <span className="mb-0.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Search
          </span>
          <span className={`flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 ${compact ? "px-2.5 py-1.5" : "px-3 py-2"}`}>
            <Search className="h-4 w-4 text-slate-500" />
            <input
              className="w-full border-none bg-transparent text-sm text-slate-900 outline-none"
              placeholder={searchPlaceholder}
              value={searchValue}
              onChange={handleSearchChange}
            />
            {collapsibleSearch ? (
              <button
                type="button"
                className="rounded p-0.5 text-slate-500 hover:bg-slate-200 hover:text-slate-700"
                onClick={() => setShowSearch(false)}
                aria-label="Hide search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </span>
        </label>
        ) : null}
        {filters.map((filter) => (
          <label key={filter.id} className={compact ? "min-w-[160px]" : "min-w-[180px]"}>
            <span className="mb-0.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              {filter.label}
            </span>
            <select
              className={`w-full rounded-lg border border-slate-300 bg-slate-50 text-sm text-slate-900 ${compact ? "px-2.5 py-1.5" : "px-3 py-2"}`}
              value={filter.value}
              onChange={(event) => filter.onChange(event.target.value)}
            >
              {filter.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
    </section>
  );
}

