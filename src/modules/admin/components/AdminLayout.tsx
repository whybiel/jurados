import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { AdminSidebar } from './AdminSidebar'
import { AdminTopbar } from './AdminTopbar'

export function AdminLayout() {
  return (
    <div className="flex min-h-screen bg-surface">
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col bg-white">
        <Suspense fallback={<div className="h-[80px]" />}>
          <AdminTopbar />
        </Suspense>
        <main className="flex flex-1 flex-col gap-6 px-10 py-8">
          <Suspense fallback={null}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
