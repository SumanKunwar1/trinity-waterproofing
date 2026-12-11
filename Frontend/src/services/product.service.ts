import { API_URL } from "../config/index"
const API_BASE_URL = API_URL

export interface Product {
  _id?: string
  id: string
  name: string
  price: number
  brand?: string
  category?: string
  type: string
  packSize?: string
  coverage?: string
  /** Comma-separated application areas, e.g. "Roof, Basement" */
  application?: string
  waterproofingRating?: string
  durationYears?: number
  images?: string[]
  video?: string
  description: string
  details?: string[]
  applicationInstructions?: string[]
  inStock?: boolean
  featured?: boolean
  rating?: number
  reviewCount?: number
  seoTitle?: string
  seoDescription?: string
  seoKeywords?: string
  createdAt?: string
  updatedAt?: string
}

export type ProductSort = "newest" | "oldest" | "price-asc" | "price-desc" | "name-asc" | "name-desc" | "featured"

export interface ProductQuery {
  page?: number
  limit?: number
  search?: string
  category?: string[]
  type?: string[]
  brand?: string[]
  application?: string[]
  inStock?: boolean
  featured?: boolean
  minPrice?: number
  maxPrice?: number
  sort?: ProductSort
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNextPage: boolean
  hasPrevPage: boolean
}

export interface PaginatedProducts {
  products: Product[]
  pagination: Pagination
}

export interface ProductFilters {
  categories: string[]
  types: string[]
  brands: string[]
  applications: string[]
  categoryCounts: Record<string, number>
  priceRange: { min: number; max: number }
}

/** "Roof, Basement" -> ["Roof", "Basement"] */
export const splitApplications = (value?: string) =>
  (value || "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean)

export const formatPrice = (price: number) => `Rs ${Number(price || 0).toLocaleString("en-IN")}`

export class ApiError extends Error {
  status: number
  fieldErrors: Record<string, string>
  constructor(message: string, status: number, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

const adminToken = () => sessionStorage.getItem("adminToken")

const toQueryString = (query: ProductQuery) => {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue
    if (Array.isArray(value)) {
      if (value.length) params.set(key, value.join(","))
    } else {
      params.set(key, String(value))
    }
  }
  const qs = params.toString()
  return qs ? `?${qs}` : ""
}

class ProductService {
  private async request<T>(url: string, options: RequestInit = {}, admin = false): Promise<T> {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 60000) // uploads can be slow

    const headers: Record<string, string> = { ...(options.headers as Record<string, string>) }
    if (admin) {
      const token = adminToken()
      if (token) headers.Authorization = `Bearer ${token}`
    }

    try {
      const response = await fetch(`${API_BASE_URL}${url}`, { ...options, headers, signal: controller.signal })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        if (admin && response.status === 401) {
          window.dispatchEvent(new Event("admin-session-expired"))
        }
        throw new ApiError(
          data.message || `Request failed (${response.status})`,
          response.status,
          data.errors || {},
        )
      }
      return data as T
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        throw new ApiError("The request took too long. Please try again.", 408)
      }
      if (error instanceof ApiError) throw error
      throw new ApiError("Could not reach the server. Check your connection and try again.", 0)
    } finally {
      clearTimeout(timeout)
    }
  }

  /** Paginated, filtered list. Used by the shop and the admin table. */
  list(query: ProductQuery = {}): Promise<PaginatedProducts> {
    return this.request(`/products${toQueryString({ page: 1, ...query })}`)
  }

  /** Every product, unpaginated (small lists such as related products). */
  getAll(query: Omit<ProductQuery, "page" | "limit"> = {}): Promise<Product[]> {
    return this.request(`/products${toQueryString(query)}`)
  }

  getFilters(): Promise<ProductFilters> {
    return this.request("/products/filters")
  }

  getFeatured(limit = 8): Promise<Product[]> {
    return this.request(`/products/featured?limit=${limit}`)
  }

  getProductById(id: string): Promise<Product> {
    return this.request(`/products/${encodeURIComponent(id)}`)
  }

  createProduct(formData: FormData): Promise<Product> {
    return this.request("/products", { method: "POST", body: formData }, true)
  }

  updateProduct(id: string, formData: FormData): Promise<Product> {
    return this.request(`/products/${encodeURIComponent(id)}`, { method: "PUT", body: formData }, true)
  }

  updateStatus(id: string, status: { inStock?: boolean; featured?: boolean }): Promise<Product> {
    return this.request(
      `/products/${encodeURIComponent(id)}/status`,
      { method: "PATCH", body: JSON.stringify(status), headers: { "Content-Type": "application/json" } },
      true,
    )
  }

  deleteProduct(id: string): Promise<{ message: string }> {
    return this.request(`/products/${encodeURIComponent(id)}`, { method: "DELETE" }, true)
  }
}

export const productService = new ProductService()
export default productService
