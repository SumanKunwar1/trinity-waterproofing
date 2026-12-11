// Frontend configuration file
const ENV_API_URL: string = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api"

// On the live site, call the API on the same address the visitor opened (www or not).
// A fixed full URL breaks every page that loads data when the other address is used,
// because the browser treats it as a cross-site request.
const sameSiteApi = (): string | null => {
  if (typeof window === "undefined") return null
  try {
    const api = new URL(ENV_API_URL, window.location.origin)
    const strip = (host: string) => host.replace(/^www\./, "")
    if (api.hostname !== window.location.hostname && strip(api.hostname) === strip(window.location.hostname)) {
      return api.pathname.replace(/\/+$/, "")
    }
  } catch {
    /* fall through */
  }
  return null
}

export const API_URL = sameSiteApi() || ENV_API_URL
export const APP_NAME = import.meta.env.VITE_APP_NAME || "Trinity Waterproofing"
export const APP_VERSION = import.meta.env.VITE_APP_VERSION || "1.0.0"

export const config = {
  apiUrl: API_URL,
  appName: APP_NAME,
  environment: import.meta.env.NODE_ENV || "development",
}

// Company details shown across the site
export const COMPANY = {
  name: "Trinity Waterproofing",
  email: "info@trinitywaterproofing.com.np",
  phone: "+977 985-1042257",
  website: "https://www.trinitywaterproofing.com.np",
}

// Checkout pricing (Nepali rupees). Confirm these with the business before going live.
export const PRICING = {
  vatRate: 0.13,
  freeDeliveryThreshold: 10000,
  deliveryCharge: 15,
}

// Environment check
export const isDevelopment = import.meta.env.DEV
export const isProduction = import.meta.env.PROD

// API Configuration
export const API_CONFIG = {
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
}

// Debug logging in development
if (config.environment === "development") {
  console.log("API Configuration:", {
    API_URL,
    APP_NAME,
    APP_VERSION,
    isDevelopment,
    isProduction,
  })
}
