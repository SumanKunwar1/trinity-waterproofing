import type React from "react"
import { useCallback, useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Package, Users, ShoppingCart, Wallet, RefreshCw, AlertCircle, Plus, Star, PackageX, MessageSquare } from "lucide-react"
import { useAdminAuth } from "../../context/AdminAuthContext"
import { formatPrice } from "../../services/product.service"
import { API_URL } from "../../config/index"

const API_BASE_URL = API_URL

interface DashboardStats {
  products: {
    total: number
    inStock: number
    outOfStock: number
    featured: number
    byCategory: { category: string; count: number; value: number }[]
    recent: { _id: string; id: string; name: string; price: number; images?: string[]; category: string; inStock: boolean; createdAt: string }[]
  }
  orders: {
    total: number
    active: number
    cancelled: number
    revenue: number
    statusCounts: Record<string, number>
    recent: { _id: string; customer: string; amount: number; status: string; itemCount: number; date?: string }[]
  }
  users: { total: number }
  reviews: { total: number }
  generatedAt: string
}

const statusLabel = (status: string) =>
  status
    .replace(/^order-/, "")
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())

const statusColor = (status: string) => {
  const s = status.toLowerCase()
  if (s.includes("cancel")) return "bg-red-100 text-red-800"
  if (s.includes("deliver") || s.includes("complete")) return "bg-green-100 text-green-800"
  if (s.includes("ship")) return "bg-purple-100 text-purple-800"
  if (s.includes("confirm") || s.includes("process")) return "bg-blue-100 text-blue-800"
  return "bg-yellow-100 text-yellow-800"
}

const formatDate = (value?: string) =>
  value ? new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—"

const StatCard: React.FC<{ title: string; value: string; note: string; icon: React.ElementType; color: string; to?: string }> = ({
  title,
  value,
  note,
  icon: Icon,
  color,
  to,
}) => {
  const body = (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5 h-full hover:shadow transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
        </div>
        <div className={`p-3 rounded-full ${color}`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
      </div>
      <p className="mt-3 text-sm text-gray-500">{note}</p>
    </div>
  )
  return to ? <Link to={to}>{body}</Link> : body
}

const AdminDashboard = () => {
  const { token, adminUser } = useAdminAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE_URL}/admin/stats`, { headers: { Authorization: `Bearer ${token}` } })
      const body = await res.json().catch(() => ({}))
      if (res.status === 401) window.dispatchEvent(new Event("admin-session-expired"))
      if (!res.ok) throw new Error(body.message || `Could not load statistics (${res.status})`)
      setStats(body.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load statistics")
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    load()
  }, [load])

  const maxCategoryCount = Math.max(1, ...(stats?.products.byCategory.map((c) => c.count) || [1]))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">Welcome back{adminUser?.fullName ? `, ${adminUser.fullName.split(" ")[0]}` : ""}. Here is how Trinity Waterproofing is doing.</p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 border border-gray-300 bg-white rounded-md px-3 py-2"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          {stats ? `Updated ${new Date(stats.generatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Refresh"}
        </button>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-800 rounded-md px-4 py-3 text-sm">
          <AlertCircle size={18} /> {error}
          <button onClick={load} className="ml-auto underline">
            Try again
          </button>
        </div>
      )}

      {loading && !stats ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 bg-white rounded-lg border border-gray-200 animate-pulse" />
          ))}
        </div>
      ) : (
        stats && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <StatCard
                title="Products"
                value={stats.products.total.toLocaleString()}
                note={`${stats.products.inStock} in stock · ${stats.products.outOfStock} out of stock`}
                icon={Package}
                color="bg-blue-500"
                to="/admin/products"
              />
              <StatCard
                title="Orders"
                value={stats.orders.total.toLocaleString()}
                note={`${stats.orders.active} active · ${stats.orders.cancelled} cancelled`}
                icon={ShoppingCart}
                color="bg-purple-500"
                to="/admin/orders"
              />
              <StatCard
                title="Order revenue"
                value={formatPrice(stats.orders.revenue)}
                note="Total of all orders that were not cancelled"
                icon={Wallet}
                color="bg-emerald-500"
              />
              <StatCard
                title="Registered customers"
                value={stats.users.total.toLocaleString()}
                note={`${stats.reviews.total} customer review${stats.reviews.total === 1 ? "" : "s"}`}
                icon={Users}
                color="bg-amber-500"
                to="/admin/users"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Recent orders */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900">Recent orders</h2>
                  <Link to="/admin/orders" className="text-sm font-medium text-blue-600 hover:text-blue-800">
                    View all
                  </Link>
                </div>
                {stats.orders.recent.length === 0 ? (
                  <p className="px-5 py-10 text-center text-sm text-gray-500">No orders have been placed yet.</p>
                ) : (
                  <ul className="divide-y divide-gray-100">
                    {stats.orders.recent.map((o) => (
                      <li key={o._id} className="px-5 py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-medium text-gray-900 truncate">{o.customer}</p>
                          <p className="text-xs text-gray-500">
                            #{o._id.slice(-6).toUpperCase()} · {o.itemCount} item{o.itemCount === 1 ? "" : "s"} · {formatDate(o.date)}
                          </p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="font-medium text-gray-900">{formatPrice(o.amount)}</p>
                          <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${statusColor(o.status)}`}>
                            {statusLabel(o.status)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Products by category */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900">Products by category</h2>
                  <span className="text-xs text-gray-500">{stats.products.byCategory.length} categories</span>
                </div>
                {stats.products.byCategory.length === 0 ? (
                  <p className="px-5 py-10 text-center text-sm text-gray-500">No products yet.</p>
                ) : (
                  <ul className="px-5 py-4 space-y-3">
                    {stats.products.byCategory.map((c) => (
                      <li key={c.category}>
                        <Link to={`/admin/products?category=${encodeURIComponent(c.category)}`} className="block group">
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-gray-800 group-hover:text-blue-600">{c.category}</span>
                            <span className="text-gray-500">
                              {c.count} product{c.count === 1 ? "" : "s"}
                            </span>
                          </div>
                          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-500 rounded-full" style={{ width: `${(c.count / maxCategoryCount) * 100}%` }} />
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Recently added */}
              <div className="lg:col-span-2 bg-white rounded-lg shadow-sm border border-gray-200">
                <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900">Recently added products</h2>
                  <Link to="/admin/products" className="text-sm font-medium text-blue-600 hover:text-blue-800">
                    Manage
                  </Link>
                </div>
                {stats.products.recent.length === 0 ? (
                  <p className="px-5 py-10 text-center text-sm text-gray-500">No products yet.</p>
                ) : (
                  <ul className="divide-y divide-gray-100">
                    {stats.products.recent.map((p) => (
                      <li key={p._id} className="px-5 py-3 flex items-center gap-3">
                        <img src={p.images?.[0] || "/placeholder.svg"} alt="" className="w-10 h-10 rounded object-cover bg-gray-100" />
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-gray-900 truncate">{p.name}</p>
                          <p className="text-xs text-gray-500">
                            {p.category} · added {formatDate(p.createdAt)}
                          </p>
                        </div>
                        <p className="text-sm font-medium text-gray-900 whitespace-nowrap">{formatPrice(p.price)}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Catalogue health + quick actions */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5 space-y-4">
                <h2 className="text-lg font-semibold text-gray-900">Catalogue</h2>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-gray-700">
                      <Star size={15} className="text-yellow-500" /> Featured on home page
                    </span>
                    <span className="font-medium">{stats.products.featured}</span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-gray-700">
                      <PackageX size={15} className="text-red-500" /> Out of stock
                    </span>
                    <Link to="/admin/products?stock=out" className="font-medium text-blue-600 hover:underline">
                      {stats.products.outOfStock}
                    </Link>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-gray-700">
                      <MessageSquare size={15} className="text-gray-500" /> Customer reviews
                    </span>
                    <span className="font-medium">{stats.reviews.total}</span>
                  </li>
                </ul>
                {stats.products.featured === 0 && stats.products.total > 0 && (
                  <p className="text-xs text-gray-500 bg-gray-50 rounded p-2">
                    No products are featured, so the home page shows the newest products. Star a product on the Products page to feature it.
                  </p>
                )}
                <button
                  onClick={() => navigate("/admin/products")}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700"
                >
                  <Plus size={16} /> Manage products
                </button>
              </div>
            </div>
          </>
        )
      )}
    </div>
  )
}

export default AdminDashboard
