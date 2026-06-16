import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Header from './Header'

export default function Layout() {
  return (
    <div style={{
      display: 'flex',
      height: '100vh',
      background: '#080b14',
      overflow: 'hidden',
    }}>
      <Sidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        <Header />
        <main
          style={{ flex: 1, overflowY: 'auto', padding: '28px 32px' }}
          className="grid-bg"
        >
          <Outlet />
        </main>
      </div>
    </div>
  )
}
