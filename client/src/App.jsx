import { Link, Route, Routes } from 'react-router-dom'
import Footer from './components/Footer'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import { AboutPage, ContactPage, HowItWorksPage } from './pages/StaticPages'
import { LoginPage, RegisterPage } from './pages/AuthPages'
import DashboardPage from './pages/Dashboard'
import FarmerLayout from './components/farmer/FarmerLayout'
import FarmerOverviewPage from './pages/farmer/FarmerOverviewPage'
import { FarmerCropFormPage, FarmerCropsPage } from './pages/farmer/FarmerCropsPages'
import FarmerMarketPage from './pages/farmer/FarmerMarketPage'
import FarmerEnquiriesPage from './pages/farmer/FarmerEnquiriesPage'
import { FarmerNotificationsPage, FarmerProfilePage, FarmerSettingsPage } from './pages/farmer/FarmerAccountPages'
import { CropMarketPage, MarketRatesPage } from './pages/MarketplacePages'
import Home from './pages/Home'
import BuyerLayout from './components/buyer/BuyerLayout'
import BuyerOverviewPage from './pages/buyer/BuyerOverviewPage'
import { BuyerCropsPage, BuyerCropDetailsPage, BuyerFarmersPage } from './pages/buyer/BuyerMarketplacePages'
import BuyerEnquiriesPage from './pages/buyer/BuyerEnquiriesPage'
import BuyerMarketPage from './pages/buyer/BuyerMarketPage'
import { BuyerNotificationsPage, BuyerProfilePage, BuyerSettingsPage } from './pages/buyer/BuyerAccountPages'
import AdminLayout from './components/admin/AdminLayout'
import AdminOverviewPage from './pages/admin/AdminOverviewPage'
import AdminUsersPage from './pages/admin/AdminUsersPage'
import AdminCropsPage from './pages/admin/AdminCropsPage'
import AdminMarketPage from './pages/admin/AdminMarketPage'
import AdminEnquiriesPage from './pages/admin/AdminEnquiriesPage'
import AdminAnalyticsPage from './pages/admin/AdminAnalyticsPage'
import { AdminProfilePage, AdminSettingsPage } from './pages/admin/AdminAccountPages'
import AdminLogsPage from './pages/admin/AdminLogsPage'
import './site.css'
import './farmer.css'
import './buyer.css'
import './admin.css'

function NotFoundPage() {
  return (
    <main className="inner-page not-found container">
      <span className="section-kicker">404 · Page not found</span>
      <h1>This page is not part of the market.</h1>
      <Link className="button button-primary" to="/">Return home</Link>
    </main>
  )
}

export default function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/market" element={<CropMarketPage />} />
        <Route path="/rates" element={<MarketRatesPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/farmer" element={<ProtectedRoute roles={['farmer']}><FarmerLayout /></ProtectedRoute>}>
          <Route index element={<FarmerOverviewPage />} />
          <Route path="dashboard" element={<FarmerOverviewPage />} />
          <Route path="profile" element={<FarmerProfilePage />} />
          <Route path="crops" element={<FarmerCropsPage />} />
          <Route path="crops/new" element={<FarmerCropFormPage />} />
          <Route path="crops/:cropId/edit" element={<FarmerCropFormPage />} />
          <Route path="market-prices" element={<FarmerMarketPage />} />
          <Route path="enquiries" element={<FarmerEnquiriesPage />} />
          <Route path="notifications" element={<FarmerNotificationsPage />} />
          <Route path="settings" element={<FarmerSettingsPage />} />
        </Route>
        <Route path="/buyer" element={<ProtectedRoute roles={['buyer']}><BuyerLayout /></ProtectedRoute>}>
          <Route index element={<BuyerOverviewPage />} />
          <Route path="dashboard" element={<BuyerOverviewPage />} />
          <Route path="crops" element={<BuyerCropsPage />} />
          <Route path="crops/:cropId" element={<BuyerCropDetailsPage />} />
          <Route path="farmers" element={<BuyerFarmersPage />} />
          <Route path="enquiries" element={<BuyerEnquiriesPage />} />
          <Route path="market-prices" element={<BuyerMarketPage />} />
          <Route path="notifications" element={<BuyerNotificationsPage />} />
          <Route path="profile" element={<BuyerProfilePage />} />
          <Route path="settings" element={<BuyerSettingsPage />} />
        </Route>
        <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminLayout /></ProtectedRoute>}>
          <Route index element={<AdminOverviewPage />} />
          <Route path="dashboard" element={<AdminOverviewPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="crops" element={<AdminCropsPage />} />
          <Route path="market-prices" element={<AdminMarketPage />} />
          <Route path="enquiries" element={<AdminEnquiriesPage />} />
          <Route path="analytics" element={<AdminAnalyticsPage />} />
          <Route path="logs" element={<AdminLogsPage />} />
          <Route path="profile" element={<AdminProfilePage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
        </Route>
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <Footer />
    </div>
  )
}
