import { Toaster } from 'sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from '@/contexts/AuthContext'
import { ErrorBoundary } from 'react-error-boundary'
import { useEffect } from 'react'

// Pages publiques
import Index from '@/pages/Index'
import Destinations from '@/pages/Destinations'
import Listings from '@/pages/Listings'
import ListingDetail from '@/pages/ListingDetail'
import OrganizeTrip from '@/pages/OrganizeTrip'
import Flights from '@/pages/Flights'
import About from '@/pages/About'
import Blog from '@/pages/Blog'
import NotFound from '@/pages/NotFound'
import { CurrencyProvider } from '@/crochets/utiliser-devise'
import { I18nProvider } from '@/crochets/utiliser-i18n'
import { CartProvider } from '@/crochets/utiliser-panier'
import Checkout from '@/pages/Checkout'
import PayMTN from '@/pages/PayMTN'
import PayOrange from '@/pages/PayOrange'
import PayCard from '@/pages/PayCard'
import PaymentCallback from '@/pages/PaymentCallback'
import AdminTransactions from '@/pages/AdminTransactions'

// Pages d'authentification
import { LoginForm } from '@/components/auth/LoginForm'
import SignUp from '@/pages/SignUp'
import ForgotPassword from '@/pages/ForgotPassword'
import ResetPassword from '@/pages/ResetPassword'

// Layouts
import { AdminLayout } from '@/layouts/AdminLayout'

// Pages d'administration
import AdminDashboard from '@/pages/admin/Dashboard'
import AdminLogin from '@/pages/admin/AdminLogin'
import AdminProperties from '@/pages/admin/AdminProperties'
import AdminPayments from '@/pages/admin/AdminPayments'
import AdminUsers from '@/pages/admin/AdminUsers'
import PartnerApplications from '@/pages/admin/PartnerApplications'
import PartnerIntegrations from '@/pages/admin/PartnerIntegrations'
import PartnerDashboard from '@/pages/PartnerDashboard'
import ManualPartnerManagement from '@/pages/admin/ManualPartnerManagement'
import SupportCases from '@/pages/admin/SupportCases'
import Dashboard from '@/pages/Dashboard'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

// Composant pour afficher les erreurs
function ErrorFallback({ error, resetErrorBoundary }: { error: Error, resetErrorBoundary: () => void }) {
  return (
    <div role="alert" className="p-4 max-w-2xl mx-auto mt-10 bg-red-50 rounded-lg">
      <h2 className="text-xl font-bold text-red-800">Une erreur est survenue</h2>
      <pre className="mt-2 p-4 bg-white rounded text-red-600 overflow-auto">
        {error.message}
      </pre>
      <button
        onClick={resetErrorBoundary}
        className="mt-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
      >
        Réessayer
      </button>
    </div>
  )
}

// Composant pour protéger les routes d'administration
const ProtectedRoute = ({ children, adminOnly = false, ownerOnly = false }: { children: React.ReactNode, adminOnly?: boolean, ownerOnly?: boolean }) => {
  const { user, loading, isAdmin, isOwner } = useAuth()
  const location = useLocation()
  
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    )
  }
  
  if (!user) {
    return <Navigate to={adminOnly ? '/admin/login' : '/login'} state={{ from: location }} replace />
  }
  
  if (adminOnly && !isAdmin) {
    return <Navigate to="/" replace />
  }

  if (ownerOnly && !isOwner) {
    return <Navigate to="/" replace />
  }
  
  return <>{children}</>
}

// Composant pour gérer le scroll en haut de page lors du changement de route
const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
};

const NormalizePath = () => {
  const location = useLocation();
  const pathname = location.pathname.replace(/\/{2,}/g, '/');

  if (pathname !== location.pathname) {
    return <Navigate to={`${pathname}${location.search}${location.hash}`} replace />;
  }

  return null;
};

// Composant principal de l'application
const AppContent = () => {
  return (
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <TooltipProvider>
        <Toaster position="top-right" richColors closeButton />
        <BrowserRouter>
          <NormalizePath />
          <ScrollToTop />
          <Routes>
            {/* Routes publiques */}
            <Route path="/" element={<Index />} />
            <Route path="/destinations" element={<Destinations />} />
            <Route path="/listings" element={<Listings />} />
            <Route path="/listings/:id" element={<ListingDetail />} />
            <Route path="/organize-trip" element={<OrganizeTrip />} />
            <Route path="/flights" element={<Flights />} />
            <Route path="/about" element={<About />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/pay/mtn" element={<PayMTN />} />
            <Route path="/pay/orange" element={<PayOrange />} />
            <Route path="/pay/card" element={<PayCard />} />
            <Route path="/payment/callback" element={<PaymentCallback />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/partner"
              element={
                <ProtectedRoute>
                  <PartnerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/owner"
              element={
                <ProtectedRoute ownerOnly>
                  <PartnerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/ower"
              element={
                <ProtectedRoute ownerOnly>
                  <PartnerDashboard />
                </ProtectedRoute>
              }
            />
            
            {/* Routes d'authentification */}
            <Route path="/login" element={<LoginForm />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            
            {/* Routes d'administration protégées */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute adminOnly>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboard />} />
              <Route path="bookings" element={<AdminTransactions />} />
              <Route path="transactions" element={<AdminTransactions />} />
              <Route path="properties" element={<AdminProperties />} />
              <Route path="payments" element={<AdminPayments />} />
              <Route path="partner-applications" element={<PartnerApplications />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="integrations" element={<PartnerIntegrations />} />
              <Route path="manual-partners" element={<ManualPartnerManagement />} />
              <Route path="support" element={<SupportCases />} />
            </Route>
            
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </ErrorBoundary>
  );
};

// Fournisseurs de contexte principaux
const App = () => (
  <QueryClientProvider client={queryClient}>
    <I18nProvider>
      <CurrencyProvider>
        <CartProvider>
          <AuthProvider>
            <AppContent />
          </AuthProvider>
        </CartProvider>
      </CurrencyProvider>
    </I18nProvider>
  </QueryClientProvider>
);

export default App;