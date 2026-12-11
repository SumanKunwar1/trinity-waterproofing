import type React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

interface PaginationProps {
  page: number
  totalPages: number
  total: number
  limit: number
  onPageChange: (page: number) => void
  /** "light" for the admin panel, "dark" for the public site */
  variant?: "light" | "dark"
  itemLabel?: string
  pageSizeOptions?: number[]
  onLimitChange?: (limit: number) => void
}

/** Page numbers with ellipses, e.g. 1 … 4 5 6 … 12 */
const pageItems = (page: number, totalPages: number): (number | "…")[] => {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1)
  const items: (number | "…")[] = [1]
  const start = Math.max(2, page - 1)
  const end = Math.min(totalPages - 1, page + 1)
  if (start > 2) items.push("…")
  for (let i = start; i <= end; i++) items.push(i)
  if (end < totalPages - 1) items.push("…")
  items.push(totalPages)
  return items
}

const styles = {
  light: {
    text: "text-gray-600",
    strong: "text-gray-900 font-medium",
    button: "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50",
    active: "border border-blue-600 bg-blue-600 text-white",
    select: "border border-gray-300 bg-white text-gray-700 rounded-md px-2 py-1 text-sm",
    dots: "text-gray-400",
  },
  dark: {
    text: "text-ivory/60",
    strong: "text-ivory font-medium",
    button: "bg-navy/50 text-ivory hover:bg-navy/70 border border-ivory/10",
    active: "bg-gold text-charcoal font-semibold border border-gold",
    select: "bg-navy/50 text-ivory border border-ivory/10 rounded-lg px-2 py-1 text-sm",
    dots: "text-ivory/40",
  },
}

const Pagination: React.FC<PaginationProps> = ({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
  variant = "light",
  itemLabel = "products",
  pageSizeOptions,
  onLimitChange,
}) => {
  const s = styles[variant]
  const from = total === 0 ? 0 : (page - 1) * limit + 1
  const to = Math.min(page * limit, total)
  const go = (p: number) => p >= 1 && p <= totalPages && p !== page && onPageChange(p)

  return (
    <nav aria-label="Pagination" className="flex flex-col sm:flex-row items-center justify-between gap-3">
      <div className={`text-sm ${s.text} flex items-center gap-3`}>
        <span>
          Showing <span className={s.strong}>{from}</span>–<span className={s.strong}>{to}</span> of{" "}
          <span className={s.strong}>{total}</span> {itemLabel}
        </span>
        {pageSizeOptions && onLimitChange && (
          <label className="flex items-center gap-1.5">
            <span className="sr-only sm:not-sr-only">Per page</span>
            <select value={limit} onChange={(e) => onLimitChange(Number(e.target.value))} className={s.select}>
              {pageSizeOptions.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => go(page - 1)}
            disabled={page <= 1}
            aria-label="Previous page"
            className={`p-2 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${s.button}`}
          >
            <ChevronLeft size={16} />
          </button>

          {pageItems(page, totalPages).map((item, i) =>
            item === "…" ? (
              <span key={`dots-${i}`} className={`px-1.5 ${s.dots}`}>
                …
              </span>
            ) : (
              <button
                type="button"
                key={item}
                onClick={() => go(item)}
                aria-current={item === page ? "page" : undefined}
                className={`min-w-[2.25rem] px-2.5 py-1.5 rounded-lg text-sm transition-colors ${
                  item === page ? s.active : s.button
                }`}
              >
                {item}
              </button>
            ),
          )}

          <button
            type="button"
            onClick={() => go(page + 1)}
            disabled={page >= totalPages}
            aria-label="Next page"
            className={`p-2 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${s.button}`}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </nav>
  )
}

export default Pagination
