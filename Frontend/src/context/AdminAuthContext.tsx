// context/AdminAuthContext.tsx
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react"
import { useNavigate } from "react-router-dom"
import { API_URL } from "../config/index"

const API_BASE_URL = API_URL

export interface AdminUser {
  _id: string
  username: string
  fullName: string
  email: string
  role: "admin" | "sub-admin"
  status: "active" | "inactive"
  createdAt: string
}

interface AdminAuthContextType {
  adminUser: AdminUser | null
  /** Resolves to null on success, or an error message to show. */
  login: (emailOrUsername: string, password: string) => Promise<string | null>
  logout: () => void
  isLoading: boolean
  isAuthLoading: boolean
  hasPermission: (permission: string) => boolean
  token: string | null
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined)

export function useAdminAuth() {
  const context = useContext(AdminAuthContext)
  if (context === undefined) {
    throw new Error("useAdminAuth must be used within an AdminAuthProvider")
  }
  return context
}

const USER_KEY = "adminUser"
const TOKEN_KEY = "adminToken"

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isAuthLoading, setIsAuthLoading] = useState(true)
  const navigate = useNavigate()

  const clearSession = useCallback(() => {
    setAdminUser(null)
    setToken(null)
    sessionStorage.removeItem(USER_KEY)
    sessionStorage.removeItem(TOKEN_KEY)
  }, [])

  // Restore a saved session, but only if the server still accepts its token.
  useEffect(() => {
    const storedToken = sessionStorage.getItem(TOKEN_KEY)
    if (!storedToken) {
      setIsAuthLoading(false)
      return
    }

    fetch(`${API_BASE_URL}/admin/me`, { headers: { Authorization: `Bearer ${storedToken}` } })
      .then(async (res) => {
        if (!res.ok) throw new Error("expired")
        const body = await res.json()
        setAdminUser(body.data.user)
        setToken(storedToken)
        sessionStorage.setItem(USER_KEY, JSON.stringify(body.data.user))
      })
      .catch(clearSession)
      .finally(() => setIsAuthLoading(false))
  }, [clearSession])

  const logout = useCallback(() => {
    clearSession()
    navigate("/admin/login")
  }, [clearSession, navigate])

  // API calls fire this event when the server says the token is no longer valid.
  useEffect(() => {
    const onExpired = () => {
      if (sessionStorage.getItem(TOKEN_KEY)) logout()
    }
    window.addEventListener("admin-session-expired", onExpired)
    return () => window.removeEventListener("admin-session-expired", onExpired)
  }, [logout])

  const login = async (emailOrUsername: string, password: string): Promise<string | null> => {
    setIsLoading(true)
    try {
      const res = await fetch(`${API_BASE_URL}/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: emailOrUsername.trim(), password }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) return body.message || "Login failed. Please try again."

      setAdminUser(body.data.user)
      setToken(body.token)
      sessionStorage.setItem(USER_KEY, JSON.stringify(body.data.user))
      sessionStorage.setItem(TOKEN_KEY, body.token)
      return null
    } catch {
      return "Could not reach the server. Check your connection and try again."
    } finally {
      setIsLoading(false)
    }
  }

  const hasPermission = () => true

  return (
    <AdminAuthContext.Provider value={{ adminUser, login, logout, isLoading, isAuthLoading, hasPermission, token }}>
      {children}
    </AdminAuthContext.Provider>
  )
}

export default AdminAuthProvider
