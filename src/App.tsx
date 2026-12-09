import { Suspense } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { AdminAuthProvider } from './modules/auth/context/AdminAuthContext'
import { AppRoutes } from './routes/AppRoutes'

export default function App() {
  return (
    <BrowserRouter>
      <AdminAuthProvider>
        <Suspense fallback={null}>
          <AppRoutes />
        </Suspense>
      </AdminAuthProvider>
    </BrowserRouter>
  )
}
