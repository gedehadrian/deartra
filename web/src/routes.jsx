// Peta URL aplikasi. Kalau menambah halaman, daftarkan di sini.
// Halaman yang butuh login dibungkus <RequireAuth>; role="artist" / "admin" membatasi per peran.
import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import AppLayout from './layouts/AppLayout.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import { Loading } from './components/ui.jsx'
import Landing from './pages/Landing.jsx'

// Halaman aplikasi dimuat saat dibuka (code-splitting) supaya landing tetap ringan.
const Login = lazy(() => import('./pages/Login.jsx'))
const Register = lazy(() => import('./pages/Register.jsx'))
const Catalog = lazy(() => import('./pages/Catalog.jsx'))
const ServiceDetail = lazy(() => import('./pages/ServiceDetail.jsx'))
const MockPay = lazy(() => import('./pages/MockPay.jsx'))
const Orders = lazy(() => import('./pages/Orders.jsx'))
const OrderDetail = lazy(() => import('./pages/OrderDetail.jsx'))
const Studio = lazy(() => import('./pages/Studio.jsx'))
const Admin = lazy(() => import('./pages/Admin.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))

export const ROUTES = {
  home: '/',
  login: '/masuk',
  register: '/daftar',
  catalog: '/jasa',
  service: (id) => `/jasa/${id}`,
  mockPay: (invoice) => `/bayar-simulasi/${invoice}`,
  orders: '/pesanan',
  order: (id) => `/pesanan/${id}`,
  studio: '/studio',
  admin: '/admin',
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route element={<AppLayout />}>
          <Route path="/masuk" element={<Login />} />
          <Route path="/daftar" element={<Register />} />
          <Route path="/jasa" element={<Catalog />} />
          <Route path="/jasa/:id" element={<ServiceDetail />} />
          <Route
            path="/bayar-simulasi/:invoice"
            element={
              <RequireAuth>
                <MockPay />
              </RequireAuth>
            }
          />
          <Route
            path="/pesanan"
            element={
              <RequireAuth>
                <Orders />
              </RequireAuth>
            }
          />
          <Route
            path="/pesanan/:id"
            element={
              <RequireAuth>
                <OrderDetail />
              </RequireAuth>
            }
          />
          <Route
            path="/studio"
            element={
              <RequireAuth role="artist">
                <Studio />
              </RequireAuth>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireAuth role="admin">
                <Admin />
              </RequireAuth>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
