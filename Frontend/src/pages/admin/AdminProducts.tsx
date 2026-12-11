import type React from "react"
import { useCallback, useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { Plus, Search, X, Eye, Edit, Trash2, AlertCircle, CheckCircle2, Star, RefreshCw, Package } from "lucide-react"
import ProductForm from "../../components/admin/ProductForm"
import Pagination from "../../components/ui/Pagination"
import {
  productService,
  formatPrice,
  type Product,
  type ProductFilters,
  type ProductSort,
  type Pagination as PaginationInfo,
} from "../../services/product.service"

const PAGE_SIZES = [10, 20, 50]

const SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name-asc", label: "Name A–Z" },
  { value: "name-desc", label: "Name Z–A" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
]

const useDebounced = <T,>(value: T, delay = 350) => {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

const AdminProducts: React.FC = () => {
  const [params, setParams] = useSearchParams()
  const page = Math.max(Number(params.get("page")) || 1, 1)
  const limit = PAGE_SIZES.includes(Number(params.get("limit"))) ? Number(params.get("limit")) : 10
  const sort = (params.get("sort") as ProductSort) || "newest"
  const category = params.get("category") || ""
  const type = params.get("type") || ""
  const brand = params.get("brand") || ""
  const stock = params.get("stock") || "" // "", "in", "out"

  const [searchInput, setSearchInput] = useState(params.get("search") || "")
  const search = useDebounced(searchInput.trim())

  const [products, setProducts] = useState<Product[]>([])
  const [pagination, setPagination] = useState<PaginationInfo | null>(null)
  const [filters, setFilters] = useState<ProductFilters | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [formProduct, setFormProduct] = useState<Product | null | undefined>(undefined) // undefined = closed, null = new
  const [reloadKey, setReloadKey] = useState(0)

  /** Updates URL params; any change other than page goes back to page 1. */
  const update = useCallback(
    (changes: Record<string, string | number | undefined>) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [k, v] of Object.entries(changes)) {
            if (v === undefined || v === "" || (k === "page" && v === 1)) next.delete(k)
            else next.set(k, String(v))
          }
          if (!("page" in changes)) next.delete("page")
          return next
        },
        { replace: true },
      )
    },
    [setParams],
  )

  // Keep the debounced search in the URL.
  useEffect(() => {
    if ((params.get("search") || "") !== search) update({ search })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const loadFilters = useCallback(() => {
    productService.getFilters().then(setFilters).catch(() => setFilters(null))
  }, [])

  useEffect(loadFilters, [loadFilters])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    productService
      .list({
        page,
        limit,
        sort,
        search: search || undefined,
        category: category ? [category] : undefined,
        type: type ? [type] : undefined,
        brand: brand ? [brand] : undefined,
        inStock: stock === "in" ? true : stock === "out" ? false : undefined,
      })
      .then((res) => {
        if (cancelled) return
        setProducts(res.products)
        setPagination(res.pagination)
        // The server clamps out-of-range pages; reflect that in the URL.
        if (res.pagination.page !== page) update({ page: res.pagination.page })
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [page, limit, sort, search, category, type, brand, stock, reloadKey, update])

  const flash = (message: string) => {
    setNotice(message)
    setTimeout(() => setNotice((current) => (current === message ? null : current)), 3500)
  }

  const reload = () => {
    setReloadKey((k) => k + 1)
    loadFilters()
  }

  const handleSaved = (saved: Product, isNew: boolean) => {
    setFormProduct(undefined)
    flash(isNew ? `"${saved.name}" was created` : `"${saved.name}" was updated`)
    if (isNew && (page !== 1 || sort !== "newest")) update({ sort: "newest", page: 1 })
    reload()
  }

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`Delete "${product.name}"?\n\nThis cannot be undone.`)) return
    setBusyId(product._id || product.id)
    try {
      await productService.deleteProduct(product._id || product.id)
      flash(`"${product.name}" was deleted`)
      // Step back a page if this was the last item on it.
      if (products.length === 1 && page > 1) update({ page: page - 1 })
      reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete the product")
    } finally {
      setBusyId(null)
    }
  }

  const toggle = async (product: Product, field: "inStock" | "featured") => {
    const key = product._id || product.id
    setBusyId(key)
    try {
      const updated = await productService.updateStatus(key, { [field]: !product[field] })
      setProducts((prev) => prev.map((p) => ((p._id || p.id) === key ? updated : p)))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the product")
    } finally {
      setBusyId(null)
    }
  }

  const activeFilterCount = [category, type, brand, stock, search].filter(Boolean).length
  const clearFilters = () => {
    setSearchInput("")
    setParams(new URLSearchParams(limit !== 10 ? { limit: String(limit) } : {}), { replace: true })
  }

  const totalInCatalogue = filters ? Object.values(filters.categoryCounts).reduce((a, b) => a + b, 0) : null
  const selectClass = "px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"

  return (
    <div className="space-y-5 w-full min-w-0 pb-16">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Products</h1>
          <p className="text-gray-600 text-sm">
            {totalInCatalogue !== null ? `${totalInCatalogue} products in the catalogue` : "Manage the product catalogue"}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={reload}
            className="flex items-center gap-2 px-3 py-2 border border-gray-300 bg-white rounded-md text-sm text-gray-700 hover:bg-gray-50"
            title="Refresh"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
          <button
            onClick={() => setFormProduct(null)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium"
          >
            <Plus size={16} /> Add product
          </button>
        </div>
      </div>

      {notice && (
        <div role="status" className="flex items-center gap-2 bg-green-50 border border-green-200 text-green-800 rounded-md px-4 py-3 text-sm">
          <CheckCircle2 size={18} /> {notice}
        </div>
      )}
      {error && (
        <div role="alert" className="flex items-start justify-between gap-3 bg-red-50 border border-red-200 text-red-800 rounded-md px-4 py-3 text-sm">
          <span className="flex items-center gap-2">
            <AlertCircle size={18} /> {error}
          </span>
          <button onClick={() => setError(null)} className="text-red-600 hover:text-red-800" aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name, code, category, type or brand"
            className="pl-10 pr-9 py-2 w-full border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {searchInput && (
            <button onClick={() => setSearchInput("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600" aria-label="Clear search">
              <X size={16} />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <select value={category} onChange={(e) => update({ category: e.target.value })} className={selectClass} aria-label="Category">
            <option value="">All categories</option>
            {filters?.categories.map((c) => (
              <option key={c} value={c}>
                {c} ({filters.categoryCounts[c] || 0})
              </option>
            ))}
          </select>
          <select value={type} onChange={(e) => update({ type: e.target.value })} className={selectClass} aria-label="Type">
            <option value="">All types</option>
            {filters?.types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select value={brand} onChange={(e) => update({ brand: e.target.value })} className={selectClass} aria-label="Brand">
            <option value="">All brands</option>
            {filters?.brands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <select value={stock} onChange={(e) => update({ stock: e.target.value })} className={selectClass} aria-label="Stock">
            <option value="">Any stock</option>
            <option value="in">In stock</option>
            <option value="out">Out of stock</option>
          </select>
          <select value={sort} onChange={(e) => update({ sort: e.target.value === "newest" ? "" : e.target.value })} className={selectClass} aria-label="Sort">
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {activeFilterCount > 0 && (
            <button onClick={clearFilters} className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1 ml-1">
              <X size={14} /> Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500 tracking-wider">
              <tr>
                <th className="px-4 py-3 text-left">Product</th>
                <th className="px-4 py-3 text-left">Category / type</th>
                <th className="px-4 py-3 text-left">Pack</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-center">Stock</th>
                <th className="px-4 py-3 text-center">Featured</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading && products.length === 0
                ? Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-4 py-3" colSpan={7}>
                        <div className="h-10 bg-gray-100 rounded" />
                      </td>
                    </tr>
                  ))
                : products.map((p) => {
                    const key = p._id || p.id
                    const busy = busyId === key
                    return (
                      <tr key={key} className={`hover:bg-gray-50 ${busy || loading ? "opacity-60" : ""}`}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={p.images?.[0] || "/placeholder.svg"}
                              alt=""
                              className="w-11 h-11 rounded object-cover flex-shrink-0 bg-gray-100"
                              onError={(e) => ((e.target as HTMLImageElement).src = "/placeholder.svg")}
                            />
                            <div className="min-w-0">
                              <p className="font-medium text-gray-900 truncate max-w-[280px]" title={p.name}>
                                {p.name}
                              </p>
                              <p className="text-xs text-gray-500">
                                {p.id} · {p.brand || "—"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-gray-800">{p.category}</p>
                          <p className="text-xs text-gray-500">{p.type}</p>
                        </td>
                        <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{p.packSize || "—"}</td>
                        <td className="px-4 py-3 text-right font-medium text-gray-900 whitespace-nowrap">{formatPrice(p.price)}</td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => toggle(p, "inStock")}
                            disabled={busy}
                            title="Click to change"
                            className={`px-2.5 py-1 text-xs font-semibold rounded-full ${
                              p.inStock ? "bg-green-100 text-green-800 hover:bg-green-200" : "bg-red-100 text-red-800 hover:bg-red-200"
                            }`}
                          >
                            {p.inStock ? "In stock" : "Out of stock"}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => toggle(p, "featured")}
                            disabled={busy}
                            aria-pressed={!!p.featured}
                            title={p.featured ? "Remove from home page" : "Show on home page"}
                            className="p-1"
                          >
                            <Star size={18} className={p.featured ? "fill-yellow-400 text-yellow-500" : "text-gray-300 hover:text-yellow-400"} />
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1">
                            <a href={`/product/${p.id}`} target="_blank" rel="noreferrer" className="p-1.5 text-gray-500 hover:text-blue-600" title="View on website">
                              <Eye size={16} />
                            </a>
                            <button onClick={() => setFormProduct(p)} className="p-1.5 text-gray-500 hover:text-indigo-600" title="Edit">
                              <Edit size={16} />
                            </button>
                            <button onClick={() => handleDelete(p)} disabled={busy} className="p-1.5 text-gray-500 hover:text-red-600" title="Delete">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
            </tbody>
          </table>
        </div>

        {!loading && products.length === 0 && !error && (
          <div className="text-center py-14 px-4">
            <Package size={36} className="mx-auto text-gray-300 mb-3" />
            {activeFilterCount > 0 ? (
              <>
                <p className="text-gray-700 font-medium">No products match these filters</p>
                <button onClick={clearFilters} className="mt-2 text-sm text-blue-600 hover:text-blue-800">
                  Clear filters
                </button>
              </>
            ) : (
              <>
                <p className="text-gray-700 font-medium">No products yet</p>
                <button onClick={() => setFormProduct(null)} className="mt-2 text-sm text-blue-600 hover:text-blue-800">
                  Add your first product
                </button>
              </>
            )}
          </div>
        )}

        {pagination && pagination.total > 0 && (
          <div className="border-t border-gray-200 px-4 py-3">
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              limit={pagination.limit}
              onPageChange={(p) => update({ page: p })}
              pageSizeOptions={PAGE_SIZES}
              onLimitChange={(l) => update({ limit: l === 10 ? undefined : l })}
            />
          </div>
        )}
      </div>

      {formProduct !== undefined && (
        <ProductForm product={formProduct} filters={filters} onSaved={handleSaved} onCancel={() => setFormProduct(undefined)} />
      )}
    </div>
  )
}

export default AdminProducts
