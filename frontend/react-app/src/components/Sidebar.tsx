import { Link, useLocation } from 'react-router-dom'
import { LayoutDashboard, Upload, Layers, ChevronRight, Zap } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { motion } from 'framer-motion'

const MOCK_USERS = [
  { id: 'u1', name: 'Jordan Rivers', email: 'jordan@designflow.io', team: 'Footwear Innovation', role: 'designer' as const, initials: 'JR' },
  { id: 'u2', name: 'Sarah Jenkins', email: 'sarah@designflow.io', team: 'Footwear Design',     role: 'reviewer' as const, initials: 'SJ' },
  { id: 'u3', name: 'Marcus Vance',  email: 'marcus@designflow.io', team: 'Apparel Design',     role: 'admin'    as const, initials: 'MV' },
]

const ROLE_COLORS: Record<string, string> = {
  designer: 'text-violet-400 bg-violet-400/10 border-violet-400/20',
  reviewer:  'text-amber-400  bg-amber-400/10  border-amber-400/20',
  admin:     'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
}

export default function Sidebar() {
  const location   = useLocation()
  const sidebarOpen  = useStore(s => s.sidebarOpen)
  const currentUser  = useStore(s => s.user)
  const setUser      = useStore(s => s.setUser)

  const navItems = [
    { path: '/',       icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/upload', icon: Upload,           label: 'Upload'    },
  ]

  const handleUserChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = MOCK_USERS.find(u => u.id === e.target.value)
    if (selected) setUser({ id: selected.id, name: selected.name, email: selected.email, team: selected.team, role: selected.role })
  }

  if (!sidebarOpen) return null

  return (
    <motion.aside
      initial={{ x: -260, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      style={{ background: 'linear-gradient(180deg, #0a0f1e 0%, #080b14 100%)', borderRight: '1px solid rgba(255,255,255,0.06)' }}
      className="w-64 flex flex-col flex-shrink-0 relative z-20"
    >
      {/* Subtle top accent line */}
      <div style={{ height: 2, background: 'linear-gradient(90deg, #6366f1, #8b5cf6, #06b6d4)' }} />

      {/* Logo */}
      <div className="px-5 py-6 flex items-center gap-3">
        <div style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', borderRadius: 10, padding: '7px', boxShadow: '0 0 20px rgba(99,102,241,0.4)' }}>
          <Layers size={18} color="#fff" />
        </div>
        <div>
          <h1 style={{ fontSize: '1rem', fontWeight: 800, letterSpacing: '-0.02em', color: '#f0f4ff' }}>
            Design<span style={{ background: 'linear-gradient(135deg,#818cf8,#c084fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Flow</span>
          </h1>
          <p style={{ fontSize: '0.6rem', color: '#4b566b', fontWeight: 500, letterSpacing: '0.12em', textTransform: 'uppercase', marginTop: 1 }}>
            Asset Workflow
          </p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 space-y-1">
        {navItems.map(item => {
          const Icon = item.icon
          const isActive = location.pathname === item.path
          return (
            <Link
              key={item.path}
              to={item.path}
              style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px',
                borderRadius: 10, transition: 'all 0.18s ease',
                background: isActive ? 'rgba(99,102,241,0.12)' : 'transparent',
                border: `1px solid ${isActive ? 'rgba(99,102,241,0.3)' : 'transparent'}`,
                color: isActive ? '#818cf8' : '#6b7a99',
                fontWeight: isActive ? 600 : 500, fontSize: '0.875rem',
              }}
            >
              <Icon size={17} />
              <span style={{ flex: 1 }}>{item.label}</span>
              {isActive && <ChevronRight size={14} style={{ opacity: 0.6 }} />}
            </Link>
          )
        })}
      </nav>

      {/* Role switcher */}
      <div style={{ margin: '12px', padding: '14px', background: 'rgba(255,255,255,0.03)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)' }}>
        <label style={{ fontSize: '0.65rem', fontWeight: 600, color: '#4b566b', letterSpacing: '0.1em', textTransform: 'uppercase', display: 'block', marginBottom: 8 }}>
          Simulated Role
        </label>
        <select
          value={currentUser?.id || ''}
          onChange={handleUserChange}
          style={{
            width: '100%', padding: '7px 10px', borderRadius: 8, fontSize: '0.78rem',
            background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
            color: '#c4cde0', outline: 'none', cursor: 'pointer', fontFamily: 'Inter,sans-serif',
          }}
        >
          {MOCK_USERS.map(u => (
            <option key={u.id} value={u.id} style={{ background: '#0e1320' }}>
              {u.name} · {u.role.toUpperCase()}
            </option>
          ))}
        </select>

        {currentUser && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12 }}>
            <div style={{
              width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
              background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.7rem', fontWeight: 700, color: '#fff',
              boxShadow: '0 0 12px rgba(99,102,241,0.35)',
            }}>
              {currentUser.name.split(' ').map(n => n[0]).join('')}
            </div>
            <div style={{ minWidth: 0 }}>
              <p style={{ fontSize: '0.8rem', fontWeight: 600, color: '#e2e8f0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {currentUser.name}
              </p>
              <span style={{ fontSize: '0.65rem', fontWeight: 600, padding: '1px 6px', borderRadius: 4, border: '1px solid', display: 'inline-block', marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.08em' }}
                className={ROLE_COLORS[currentUser.role]}>
                {currentUser.role}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Footer status */}
      <div style={{ padding: '10px 16px 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
        <div className="pulse-dot" />
        <span style={{ fontSize: '0.7rem', color: '#4b566b' }}>All systems operational</span>
        <Zap size={11} style={{ color: '#34d399', marginLeft: 'auto' }} />
      </div>
    </motion.aside>
  )
}
