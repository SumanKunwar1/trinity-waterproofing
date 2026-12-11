import { useCallback, useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import { Grid, List, Search, SlidersHorizontal, X } from "lucide-react"
import { Link } from "react-router-dom"
import SEOHelmet from "../components/seo/SEOHelmet"
import { useSEOData } from "../hooks/useSEOData"
import ProductCard from "../components/shop/ProductCard"
import Pagination from "../components/ui/Pagination"
import {
  productService,
  formatPrice,
  splitApplications,
  type Product,
  type ProductFilters,
  type ProductSort,
  type Pagination as PaginationInfo,
} from "../services/product.service"
import { optimizeImage } from "../utils/image"

const PAGE_SIZE = 9

const SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "name-asc", label: "Name: A–Z" },
  { value: "name-desc", label: "Name: Z–A" },
]

type ListKey = "category" | "type" | "application" | "brand"

const FILTER_GROUPS: { key: ListKey; title: string; source: keyof Pick<ProductFilters, "categories" | "types" | "applications" | "brands"> }[] = [
  { key: "category", title: "Category", source: "categories" },
  { key: "application", title: "Where to use", source: "applications" },
  { key: "type", title: "Product type", source: "types" },
  { key: "brand", title: "Brand", source: "brands" },
]

const list = (value: string | null) => (value ? value.split(",").filter(Boolean) : [])

const ShopPage = () => {
  const { seoData } = useSEOData("/shop")
  const [params, setParams] = useSearchParams()

  const page = Math.max(Number(params.get("page")) || 1, 1)
  const sort = (params.get("sort") as ProductSort) || "featured"
  const selected: Record<ListKey, string[]> = {
    category: list(params.get("category")),
    type: list(params.get("type")),
    application: list(params.get("application")),
    brand: list(params.get("brand")),
  }
  const inStockOnly = params.get("inStock") === "true"
  const minPrice = params.get("minPrice") || ""
  const maxPrice = params.get("maxPrice") || ""
  const search = params.get("search") || ""

  const [searchInput, setSearchInput] = useState(search)
  const [priceInput, setPriceInput] = useState({ min: minPrice, max: maxPrice })
  const [products, setProducts] = useState<Product[]>([])
  const [pagination, setPagination] = useState<PaginationInfo | null>(null)
  const [filters, setFilters] = useState<ProductFilters | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")

  const update = useCallback(
    (changes: Record<string, string | number | undefined>) => {
      setParams((prev) => {
        const next = new URLSearchParams(prev)
        for (const [k, v] of Object.entries(changes)) {
          if (v === undefined || v === "" || (k === "page" && v === 1)) next.delete(k)
          else next.set(k, String(v))
        }
        if (!("page" in changes)) next.delete("page")
        return next
      })
    },
    [setParams],
  )

  // Debounce the search box into the URL.
  useEffect(() => {
    const t = setTimeout(() => {
      if (searchInput.trim() !== search) update({ search: searchInput.trim() })
    }, 350)
    return () => clearTimeout(t)
  }, [searchInput, search, update])

  useEffect(() => {
    productService.getFilters().then(setFilters).catch(() => setFilters(null))
  }, [])

  const queryKey = params.toString()
  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    setError(null)
    productService
      .list({
        page,
        limit: PAGE_SIZE,
        sort,
        search: search || undefined,
        category: selected.category,
        type: selected.type,
        application: selected.application,
        brand: selected.brand,
        inStock: inStockOnly || undefined,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
      })
      .then((res) => {
        if (cancelled) return
        setProducts(res.products)
        setPagination(res.pagination)
      })
      .catch((err) => !cancelled && setError(err.message || "Failed to load products"))
      .finally(() => !cancelled && setIsLoading(false))
    return () => {
      cancelled = true
    }
    // queryKey captures every URL-driven filter
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey])

  const goToPage = (p: number) => {
    update({ page: p })
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const toggle = (key: ListKey, value: string) => {
    const current = selected[key]
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value]
    update({ [key]: next.join(",") })
  }

  const applyPrice = () => update({ minPrice: priceInput.min, maxPrice: priceInput.max })

  const resetFilters = () => {
    setSearchInput("")
    setPriceInput({ min: "", max: "" })
    setParams(new URLSearchParams())
  }

  const activeChips: { label: string; remove: () => void }[] = [
    ...FILTER_GROUPS.flatMap(({ key }) => selected[key].map((v) => ({ label: v, remove: () => toggle(key, v) }))),
    ...(inStockOnly ? [{ label: "In stock", remove: () => update({ inStock: "" }) }] : []),
    ...(minPrice || maxPrice
      ? [
          {
            label: `${minPrice ? formatPrice(Number(minPrice)) : "Any"} – ${maxPrice ? formatPrice(Number(maxPrice)) : "Any"}`,
            remove: () => {
              setPriceInput({ min: "", max: "" })
              update({ minPrice: "", maxPrice: "" })
            },
          },
        ]
      : []),
    ...(search ? [{ label: `"${search}"`, remove: () => setSearchInput("") }] : []),
  ]

  const defaultSEO = {
    title: "Waterproofing Products - Trinity Waterproofing",
    description:
      "Shop membranes, waterproof coatings, SBR latex, admixtures and repair products from Trinity Waterproofing, Nepal.",
    keywords: ["waterproofing products", "waterproofing membrane", "SBR latex", "waterproof coating", "Nepal"],
    ogImage: "/images/shop-collection.jpg",
  }
  const currentSEO = seoData || defaultSEO

  const FilterSidebarContent = () => (
    <div className="space-y-5">
      <button
        onClick={resetFilters}
        className="w-full px-4 py-2 bg-gold/10 text-gold rounded-xl hover:bg-gold/20 transition-all border border-gold/30 text-sm font-medium"
      >
        Reset all filters
      </button>

      {FILTER_GROUPS.map(({ key, title, source }) => {
        const options = filters?.[source] || []
        if (!options.length) return null
        return (
          <div key={key} className="bg-navy/30 rounded-xl p-4">
            <h4 className="font-medium text-ivory mb-3 flex items-center gap-2 text-sm">
              <span className="w-2 h-2 bg-gold rounded-full flex-shrink-0"></span>
              {title}
            </h4>
            <div className="space-y-1.5 max-h-44 overflow-y-auto">
              {options.map((option) => (
                <label key={option} className="flex items-center gap-2 cursor-pointer hover:bg-ivory/5 p-1 rounded">
                  <input
                    type="checkbox"
                    checked={selected[key].includes(option)}
                    onChange={() => toggle(key, option)}
                    className="rounded border-ivory/20 text-gold focus:ring-gold"
                  />
                  <span className="text-ivory/80 text-sm flex-1">{option}</span>
                  {key === "category" && filters?.categoryCounts[option] !== undefined && (
                    <span className="text-ivory/40 text-xs">{filters.categoryCounts[option]}</span>
                  )}
                </label>
              ))}
            </div>
          </div>
        )
      })}

      <div className="bg-navy/30 rounded-xl p-4">
        <h4 className="font-medium text-ivory mb-3 flex items-center gap-2 text-sm">
          <span className="w-2 h-2 bg-gold rounded-full flex-shrink-0"></span>
          Price (Rs)
        </h4>
        <div className="flex gap-2">
          <input
            type="number"
            min={0}
            inputMode="numeric"
            placeholder={filters ? String(Math.floor(filters.priceRange.min)) : "Min"}
            value={priceInput.min}
            onChange={(e) => setPriceInput((p) => ({ ...p, min: e.target.value }))}
            className="w-full px-2 py-1.5 bg-navy/50 border border-ivory/10 rounded-lg text-ivory text-sm focus:outline-none focus:border-gold"
            aria-label="Minimum price"
          />
          <input
            type="number"
            min={0}
            inputMode="numeric"
            placeholder={filters ? String(Math.ceil(filters.priceRange.max)) : "Max"}
            value={priceInput.max}
            onChange={(e) => setPriceInput((p) => ({ ...p, max: e.target.value }))}
            className="w-full px-2 py-1.5 bg-navy/50 border border-ivory/10 rounded-lg text-ivory text-sm focus:outline-none focus:border-gold"
            aria-label="Maximum price"
          />
        </div>
        <button onClick={applyPrice} className="mt-2 w-full py-1.5 text-sm rounded-lg bg-gold/20 text-gold hover:bg-gold/30">
          Apply
        </button>
      </div>

      <div className="bg-navy/30 rounded-xl p-4">
        <label className="flex items-center gap-2 cursor-pointer hover:bg-ivory/5 p-1 rounded">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => update({ inStock: e.target.checked ? "true" : "" })}
            className="rounded border-ivory/20 text-gold focus:ring-gold"
          />
          <span className="text-ivory/80 text-sm">In stock only</span>
        </label>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-charcoal text-ivory">
      <SEOHelmet
        title={(currentSEO.title || defaultSEO.title) as string}
        description={(currentSEO.description || defaultSEO.description) as string}
        keywords={(currentSEO.keywords || defaultSEO.keywords) as string | string[]}
        ogImage={(currentSEO.ogImage || defaultSEO.ogImage) as string}
      />

      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="mb-10">
          <span className="inline-block text-xs uppercase tracking-widest text-gold/70 font-medium mb-3 border border-gold/30 px-4 py-1 rounded-full">
            Our Store
          </span>
          <h1 className="text-4xl sm:text-5xl font-serif font-bold text-gold mb-3">Waterproofing Products</h1>
          <p className="text-ivory/60 text-lg">
            Membranes, coatings, admixtures and repair products for every structure
            {filters ? ` · ${Object.values(filters.categoryCounts).reduce((a, b) => a + b, 0)} products` : ""}
          </p>
        </div>

        {/* Top controls */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-ivory/40 w-5 h-5" />
            <input
              type="search"
              placeholder="Search products..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-12 pr-10 py-3 bg-navy/30 border border-ivory/10 rounded-xl text-ivory placeholder-ivory/40 focus:outline-none focus:border-gold transition-colors"
            />
            {searchInput && (
              <button onClick={() => setSearchInput("")} className="absolute right-4 top-1/2 -translate-y-1/2 text-ivory/40 hover:text-ivory" aria-label="Clear search">
                <X size={16} />
              </button>
            )}
          </div>

          <select
            value={sort}
            onChange={(e) => update({ sort: e.target.value === "featured" ? "" : e.target.value })}
            className="px-4 py-3 bg-navy/30 border border-ivory/10 rounded-xl text-ivory focus:outline-none focus:border-gold cursor-pointer min-w-[180px]"
            aria-label="Sort products"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value} className="bg-charcoal">
                {o.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 bg-navy/30 rounded-xl p-1.5 border border-ivory/10">
            {(["grid", "list"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`p-2.5 rounded-lg transition-all ${viewMode === mode ? "bg-gold/20 text-gold" : "text-ivory/60 hover:text-ivory"}`}
                title={`${mode === "grid" ? "Grid" : "List"} view`}
                aria-pressed={viewMode === mode}
              >
                {mode === "grid" ? <Grid size={18} /> : <List size={18} />}
              </button>
            ))}
          </div>

          <button
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl transition-all border ${
              isFilterOpen || activeChips.length > 0 ? "bg-gold/20 text-gold border-gold/40" : "bg-gold/10 text-gold border-gold/30 hover:bg-gold/20"
            }`}
          >
            <SlidersHorizontal size={18} />
            Filters
            {activeChips.length > 0 && (
              <span className="bg-gold text-charcoal text-xs font-bold px-1.5 py-0.5 rounded-full">{activeChips.length}</span>
            )}
          </button>
        </div>

        {/* Active filter chips */}
        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-6">
            {activeChips.map((chip) => (
              <button
                key={chip.label}
                onClick={chip.remove}
                className="flex items-center gap-1.5 text-xs bg-gold/15 text-gold px-3 py-1 rounded-full border border-gold/30 hover:bg-gold/25"
              >
                {chip.label} <X size={12} />
              </button>
            ))}
            <button onClick={resetFilters} className="text-xs text-ivory/60 hover:text-ivory underline ml-1">
              Clear all
            </button>
          </div>
        )}

        <div className="flex gap-6">
          {/* Desktop sidebar */}
          <AnimatePresence>
            {isFilterOpen && (
              <motion.aside
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 280 }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.25 }}
                className="hidden lg:block flex-shrink-0 overflow-hidden"
              >
                <div className="w-[280px] sticky top-20 max-h-[calc(100vh-100px)] overflow-y-auto pr-1">
                  <FilterSidebarContent />
                </div>
              </motion.aside>
            )}
          </AnimatePresence>

          {/* Mobile drawer */}
          <AnimatePresence>
            {isFilterOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/60 lg:hidden z-40"
                onClick={() => setIsFilterOpen(false)}
              >
                <motion.div
                  initial={{ x: -320 }}
                  animate={{ x: 0 }}
                  exit={{ x: -320 }}
                  transition={{ type: "spring", damping: 25 }}
                  onClick={(e) => e.stopPropagation()}
                  className="fixed left-0 top-0 h-full w-80 bg-charcoal border-r border-ivory/10 overflow-y-auto"
                >
                  <div className="p-5">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-xl font-serif text-gold">Filters</h3>
                      <button onClick={() => setIsFilterOpen(false)} className="text-ivory/60 hover:text-ivory" aria-label="Close filters">
                        <X size={22} />
                      </button>
                    </div>
                    <FilterSidebarContent />
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Products */}
          <div className="flex-1 min-w-0">
            {error ? (
              <div className="text-center py-20">
                <p className="text-red-400 mb-4">{error}</p>
                <button onClick={() => setParams(new URLSearchParams(params))} className="bg-gold text-charcoal px-6 py-2.5 rounded-xl font-medium">
                  Try again
                </button>
              </div>
            ) : isLoading && products.length === 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="bg-navy/20 rounded-xl overflow-hidden animate-pulse">
                    <div className="aspect-[4/3] bg-navy/40" />
                    <div className="p-4 space-y-2">
                      <div className="h-4 bg-navy/40 rounded w-3/4" />
                      <div className="h-3 bg-navy/40 rounded w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-20">
                <div className="bg-charcoal/30 rounded-2xl p-12 max-w-md mx-auto border border-ivory/10">
                  <Search className="mx-auto mb-5 text-gold/60" size={40} />
                  <h3 className="text-xl font-serif text-gold mb-3">No products found</h3>
                  <p className="text-ivory/60 mb-6">No products match your search or filters.</p>
                  <button onClick={resetFilters} className="bg-gold text-charcoal px-6 py-3 rounded-xl font-medium hover:bg-opacity-90 transition-colors">
                    Clear all filters
                  </button>
                </div>
              </div>
            ) : (
              <div className={`transition-opacity ${isLoading ? "opacity-50" : ""}`}>
                {viewMode === "grid" ? (
                  <div
                    className={`grid gap-4 mb-10 ${
                      isFilterOpen ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"
                    }`}
                  >
                    {products.map((product) => (
                      <div key={product._id || product.id} className="h-full">
                        <ProductCard product={product} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4 mb-10">
                    {products.map((product) => (
                      <Link
                        key={product._id || product.id}
                        to={`/product/${product.id}`}
                        className="bg-navy/20 rounded-xl border border-ivory/10 hover:border-gold/30 transition-all p-4 flex gap-5"
                      >
                        <div className="w-28 h-28 flex-shrink-0 rounded-xl overflow-hidden bg-navy/40">
                          <img src={optimizeImage(product.images?.[0], 400)} loading="lazy" decoding="async" alt={product.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-start gap-4 mb-1">
                            <h3 className="font-serif text-ivory font-medium line-clamp-2">{product.name}</h3>
                            <span className="text-gold font-bold whitespace-nowrap">{formatPrice(product.price)}</span>
                          </div>
                          <p className="text-ivory/60 text-sm line-clamp-2 mb-2">{product.description}</p>
                          <div className="flex gap-2 flex-wrap">
                            {[product.category, product.packSize, ...splitApplications(product.application).slice(0, 3)]
                              .filter(Boolean)
                              .map((tag) => (
                                <span key={tag} className="text-xs bg-gold/15 text-gold px-2 py-0.5 rounded-full border border-gold/20">
                                  {tag}
                                </span>
                              ))}
                            {!product.inStock && (
                              <span className="text-xs bg-red-500/15 text-red-300 px-2 py-0.5 rounded-full border border-red-500/30">Out of stock</span>
                            )}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}

                {pagination && (
                  <div className="bg-charcoal/30 rounded-2xl p-4 border border-ivory/10 mb-10">
                    <Pagination
                      variant="dark"
                      page={pagination.page}
                      totalPages={pagination.totalPages}
                      total={pagination.total}
                      limit={pagination.limit}
                      onPageChange={goToPage}
                    />
                  </div>
                )}
              </div>
            )}

            <div className="bg-gradient-to-r from-gold via-yellow-400 to-gold p-5 rounded-2xl text-center shadow-2xl">
              <p className="text-charcoal font-semibold">Need help choosing? Call +977 985-1042257 for free product advice.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ShopPage
