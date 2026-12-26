import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { VisibilityProvider } from '@/components/admin/VisibilityProvider'
import { LogoProvider } from '@/components/admin/LogoProvider'

const collapsedKey = 'folioforge.admin.sidebarCollapsed'

function readCollapsed() {
  try {
    return localStorage.getItem(collapsedKey) === 'true'
  } catch {
    return false
  }
}

export function AdminLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(readCollapsed)

  const toggleSidebar = () => {
    setIsCollapsed(!isCollapsed)
    try {
      localStorage.setItem(collapsedKey, String(!isCollapsed))
    } catch {
      // The toggle still works for this session when storage is unavailable.
    }
  }

  return (
    <VisibilityProvider><LogoProvider><div className="admin-shell" data-sidebar-collapsed={isCollapsed}>
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
      <div className="workspace">
        <Topbar
          onOpenNavigation={() => setIsSidebarOpen(true)}
          isSidebarCollapsed={isCollapsed}
          onToggleSidebar={toggleSidebar}
        />
        <main className="content-area">
          <Outlet />
        </main>
      </div>
    </div></LogoProvider></VisibilityProvider>
  )
}
