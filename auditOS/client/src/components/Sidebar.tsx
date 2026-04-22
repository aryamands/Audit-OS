import { NavLink, useParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const navItems = (engId: string) => [
  { label: 'Dashboard',      to: `/engagement/${engId}` },
  { label: 'Checklist',      to: `/engagement/${engId}/checklist` },
  { label: 'Risk Register',  to: `/engagement/${engId}/risk-register` },
  { label: 'Policy Tracker', to: `/engagement/${engId}/policy-tracker` },
  { label: 'NCR / CAPA',     to: `/engagement/${engId}/ncr` },
  { label: 'Evidence Vault', to: `/engagement/${engId}/evidence` },
  { label: 'Review',         to: `/engagement/${engId}/review` },
  { label: 'Report',         to: `/engagement/${engId}/report` },
  { label: 'Client Portal',  to: `/engagement/${engId}/client-portal` },
  { label: '✦ AI Copilot',  to: `/engagement/${engId}/ai-copilot` },
]

const managerItems = (engId: string) => [
  { label: 'Manager Centre', to: `/engagement/${engId}/manager` },
]

const globalItems = [
  { label: 'Engagements',    to: '/engagements' },
  { label: 'Knowledge Base', to: '/knowledge-base' },
]

export function Sidebar() {
  const { engagementId } = useParams()
  const { user, logout } = useAuth()

  return (
    <aside className="w-56 bg-white border-r border-[#E5EAF2] flex flex-col h-screen sticky top-0 shrink-0">
      {/* Brand */}
      <div className="flex items-center gap-2 px-4 py-4 border-b border-[#E5EAF2]">
        <div className="w-6 h-6 rounded bg-[#00338D] flex items-center justify-center">
          <span className="text-white text-[11px] font-bold">A</span>
        </div>
        <span className="text-[14px] font-semibold text-[#1A1A1A]">AuditOS</span>
      </div>

      <nav className="flex-1 overflow-y-auto py-2">
        {/* Global */}
        <div className="px-3 pt-3 pb-1">
          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Global</p>
          {globalItems.map(item => (
            <NavLink key={item.to} to={item.to} end
              className={({ isActive }) =>
                `flex items-center px-2 py-1.5 rounded text-[12.5px] transition-colors mb-0.5 ${
                  isActive
                    ? 'bg-[#EEF2FF] text-[#00338D] font-medium'
                    : 'text-gray-600 hover:bg-gray-100'
                }`
              }>
              {item.label}
            </NavLink>
          ))}
        </div>

        {engagementId && (
          <>
            <div className="px-3 pt-3 pb-1">
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Engagement</p>
              {navItems(engagementId).map(item => (
                <NavLink key={item.to} to={item.to} end
                  className={({ isActive }) =>
                    `flex items-center px-2 py-1.5 rounded text-[12.5px] transition-colors mb-0.5 ${
                      isActive
                        ? 'bg-[#EEF2FF] text-[#00338D] font-medium'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`
                  }>
                  {item.label}
                </NavLink>
              ))}
            </div>

            {(user?.role === 'MANAGER' || user?.role === 'PARTNER' || user?.role === 'ADMIN') && (
              <div className="px-3 pt-3 pb-1">
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Review</p>
                {managerItems(engagementId).map(item => (
                  <NavLink key={item.to} to={item.to} end
                    className={({ isActive }) =>
                      `flex items-center px-2 py-1.5 rounded text-[12.5px] transition-colors mb-0.5 ${
                        isActive
                          ? 'bg-[#EEF2FF] text-[#00338D] font-medium'
                          : 'text-gray-600 hover:bg-gray-100'
                      }`
                    }>
                    {item.label}
                  </NavLink>
                ))}
              </div>
            )}
          </>
        )}
      </nav>

      {/* User footer */}
      <div className="border-t border-[#E5EAF2] p-3 flex items-center gap-2">
        <div className="w-7 h-7 rounded-full bg-[#00338D] flex items-center justify-center shrink-0">
          <span className="text-white text-[10px] font-semibold">
            {user?.name?.split(' ').map(s => s[0]).slice(0, 2).join('') || 'U'}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[12px] font-medium text-[#1A1A1A] truncate">{user?.name}</p>
          <p className="text-[10px] text-gray-400">{user?.role}</p>
        </div>
        <button onClick={logout} className="text-[11px] text-[#00338D] hover:underline shrink-0">
          Sign out
        </button>
      </div>
    </aside>
  )
}
