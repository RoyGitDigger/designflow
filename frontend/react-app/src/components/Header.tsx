import { Menu, Search, Bell } from 'lucide-react'
import { useStore } from '@/store/useStore'
import VueMfeWrapper from './VueMfeWrapper'

export default function Header() {
  const toggleSidebar = useStore(s => s.toggleSidebar)

  return (
    <header style={{
      background: 'rgba(8,11,20,0.85)',
      borderBottom: '1px solid rgba(255,255,255,0.06)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      padding: '0 24px',
      height: 60,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexShrink: 0,
      zIndex: 10,
      position: 'relative',
    }}>
      {/* Left */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <button
          onClick={toggleSidebar}
          style={{
            padding: '7px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.07)',
            background: 'rgba(255,255,255,0.04)', color: '#6b7a99', cursor: 'pointer',
            display: 'flex', alignItems: 'center', transition: 'all 0.15s',
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#f0f4ff'; (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.08)' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#6b7a99'; (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)' }}
        >
          <Menu size={18} />
        </button>

        <div style={{ position: 'relative' }}>
          <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#4b566b' }} />
          <input
            type="text"
            placeholder="Search assets, teams, tags…"
            style={{
              paddingLeft: 36, paddingRight: 16, paddingTop: 8, paddingBottom: 8,
              width: 300, fontSize: '0.82rem',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 10, color: '#c4cde0', outline: 'none',
              fontFamily: 'Inter,sans-serif',
              transition: 'border-color 0.2s, box-shadow 0.2s',
            }}
            onFocus={e => { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.5)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(99,102,241,0.12)' }}
            onBlur={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'; e.currentTarget.style.boxShadow = 'none' }}
          />
        </div>
      </div>

      {/* Right */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <VueMfeWrapper />
        <div style={{
          padding: '7px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.07)',
          background: 'rgba(255,255,255,0.04)', color: '#6b7a99', cursor: 'pointer',
          display: 'flex', alignItems: 'center', position: 'relative',
        }}>
          <Bell size={17} />
          <span style={{
            position: 'absolute', top: 4, right: 4, width: 7, height: 7,
            background: '#f43f5e', borderRadius: '50%', border: '1.5px solid #080b14',
          }} />
        </div>
      </div>
    </header>
  )
}
