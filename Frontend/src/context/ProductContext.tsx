import React, { createContext, useCallback, useContext, useState } from "react"
import { productService, type Product } from "../services/product.service"

export type { Product } from "../services/product.service"

/**
 * Small app-wide product store. The admin products page and the shop talk to
 * productService directly (server-side pagination); this remains for anything
 * that needs the full list at once.
 */
interface ProductContextType {
  products: Product[]
  loading: boolean
  error: string | null
  fetchProducts: () => Promise<void>
  clearError: () => void
}

const ProductContext = createContext<ProductContextType | undefined>(undefined)

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setProducts(await productService.getAll())
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch products")
    } finally {
      setLoading(false)
    }
  }, [])

  const clearError = useCallback(() => setError(null), [])

  return (
    <ProductContext.Provider value={{ products, loading, error, fetchProducts, clearError }}>
      {children}
    </ProductContext.Provider>
  )
}

export const useProducts = () => {
  const context = useContext(ProductContext)
  if (context === undefined) {
    throw new Error("useProducts must be used within ProductProvider")
  }
  return context
}
