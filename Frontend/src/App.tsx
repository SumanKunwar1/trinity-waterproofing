import type React from "react"
import { lazy, Suspense } from "react"
import { BrowserRouter as Router, Routes, Route } from "react-router-dom"
import { HelmetProvider } from "react-helmet-async"
import Navbar from "./components/layout/Navbar"
import Footer from "./components/layout/Footer"
import HomePage from "./pages/HomePage"
import CartProvider from "./context/CartContext"
import AuthProvider from "./context/AuthContext"
import AdminAuthProvider from "./context/AdminAuthContext"
import OrderProvider from "./context/OrderContext"
import { ProductProvider } from "./context/ProductContext"
import ScrollToTop from "./components/utils/ScrollToTop"

// Every page except the home page is loaded on demand, so the first visit
// only downloads what the home page needs.
const ShopPage = lazy(() => import("./pages/ShopPage"))
const ProductPage = lazy(() => import("./pages/ProductPage"))
const AboutPage = lazy(() => import("./pages/AboutPage"))
const ServicesPage = lazy(() => import("./pages/Services"))
const ContactPage = lazy(() => import("./pages/ContactPage"))
const LoginPage = lazy(() => import("./pages/LoginPage"))
const SignUpPage = lazy(() => import("./pages/SignUpPage"))
const CartPage = lazy(() => import("./pages/CartPage"))
const DashboardPage = lazy(() => import("./pages/DashboardPage"))
const CheckoutPage = lazy(() => import("./pages/CheckoutPage"))
const OrderConfirmationPage = lazy(() => import("./pages/OrderConfirmationPage"))

// Footer pages
const BlogPage = lazy(() => import("./pages/footer/Blog"))
const CareersPage = lazy(() => import("./pages/footer/career"))
const FAQPage = lazy(() => import("./pages/footer/Faq"))
const PressMediaPage = lazy(() => import("./pages/footer/PressAndMedia"))
const PrivacyPolicyPage = lazy(() => import("./pages/footer/PrivacyPolicy"))
const ShippingPolicyPage = lazy(() => import("./pages/footer/ShippingPolicy"))
const CareGuidePage = lazy(() => import("./pages/footer/CareGuide"))
const SupportCenterPage = lazy(() => import("./pages/footer/SupportCenter"))

// Admin (never downloaded by normal visitors)
const AdminLayout = lazy(() => import("./components/admin/AdminLayout"))
const AdminLoginPage = lazy(() => import("./pages/admin/AdminLoginPage"))
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"))
const AdminProducts = lazy(() => import("./pages/admin/AdminProducts"))
const AdminCategories = lazy(() => import("./pages/admin/AdminCategories"))
const AdminOrders = lazy(() => import("./pages/admin/AdminOrders"))
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"))
const AdminTestimonials = lazy(() => import("./pages/admin/AdminTestimonials"))
const AdminSliders = lazy(() => import("./pages/admin/AdminSliders"))
const AdminNavigation = lazy(() => import("./pages/admin/AdminNavigation"))
const AdminSEO = lazy(() => import("./pages/admin/AdminSEO"))
const AdminBlog = lazy(() => import("./pages/admin/AdminBlog"))
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"))

const PageLoader: React.FC<{ dark?: boolean }> = ({ dark }) => (
  <div className={`min-h-[60vh] flex items-center justify-center ${dark ? "bg-gray-50" : ""}`}>
    <div className="w-10 h-10 border-4 border-gold/30 border-t-gold rounded-full animate-spin" aria-label="Loading" />
  </div>
)

const App: React.FC = () => {
  return (
    <HelmetProvider>
      <Router>
        <AuthProvider>
          <CartProvider>
            <OrderProvider>
              <ProductProvider>
                <AdminAuthProvider>
                  <ScrollToTop />
                  <Routes>
                    {/* Admin Routes */}
                    <Route
                      path="/admin/login"
                      element={
                        <Suspense fallback={<PageLoader dark />}>
                          <AdminLoginPage />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/admin/*"
                      element={
                        <Suspense fallback={<PageLoader dark />}>
                          <AdminLayout>
                            <Suspense fallback={<PageLoader dark />}>
                              <Routes>
                                <Route index element={<AdminDashboard />} />
                                <Route path="products" element={<AdminProducts />} />
                                <Route path="categories" element={<AdminCategories />} />
                                <Route path="orders" element={<AdminOrders />} />
                                <Route path="users" element={<AdminUsers />} />
                                <Route path="testimonials" element={<AdminTestimonials />} />
                                <Route path="sliders" element={<AdminSliders />} />
                                <Route path="navigation" element={<AdminNavigation />} />
                                <Route path="seo" element={<AdminSEO />} />
                                <Route path="blog" element={<AdminBlog />} />
                                <Route path="settings" element={<AdminSettings />} />
                              </Routes>
                            </Suspense>
                          </AdminLayout>
                        </Suspense>
                      }
                    />

                    {/* Public Routes */}
                    <Route
                      path="/*"
                      element={
                        <div className="min-h-screen flex flex-col bg-ivory">
                          <Navbar />
                          <main className="flex-grow">
                            <Suspense fallback={<PageLoader />}>
                              <Routes>
                                <Route path="/" element={<HomePage />} />
                                <Route path="/shop" element={<ShopPage />} />
                                <Route path="/product/:id" element={<ProductPage />} />
                                <Route path="/about" element={<AboutPage />} />
                                <Route path="/services" element={<ServicesPage />} />
                                <Route path="/contact" element={<ContactPage />} />
                                <Route path="/login" element={<LoginPage />} />
                                <Route path="/signup" element={<SignUpPage />} />
                                <Route path="/cart" element={<CartPage />} />
                                <Route path="/dashboard" element={<DashboardPage />} />
                                <Route path="/checkout" element={<CheckoutPage />} />
                                <Route path="/order-confirmation/:orderId" element={<OrderConfirmationPage />} />

                                <Route path="/blog" element={<BlogPage />} />
                                <Route path="/blog/:slug" element={<BlogPage />} />
                                <Route path="/careers" element={<CareersPage />} />
                                <Route path="/faq" element={<FAQPage />} />
                                <Route path="/press" element={<PressMediaPage />} />
                                <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                                <Route path="/shipping" element={<ShippingPolicyPage />} />
                                <Route path="/care-guide" element={<CareGuidePage />} />
                                <Route path="/support" element={<SupportCenterPage />} />
                              </Routes>
                            </Suspense>
                          </main>
                          <Footer />
                        </div>
                      }
                    />
                  </Routes>
                </AdminAuthProvider>
              </ProductProvider>
            </OrderProvider>
          </CartProvider>
        </AuthProvider>
      </Router>
    </HelmetProvider>
  )
}

export default App
