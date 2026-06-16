import { motion, AnimatePresence } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Upload, Clock, CheckCircle, Archive, TrendingUp, Layers, ArrowUpRight, Filter } from 'lucide-react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Float, MeshDistortMaterial, Sphere } from '@react-three/drei'
import { useState, useRef } from 'react'
import { Asset } from '@/types'
import api from '@/lib/api'

/* ── Status config ── */
const STATUS_CFG: Record<string, { label: string; cls: string; dot: string }> = {
  draft:     { label: 'Draft',     cls: 'badge-draft',     dot: '#64748b' },
  in_review: { label: 'In Review', cls: 'badge-in_review', dot: '#f59e0b' },
  approved:  { label: 'Approved',  cls: 'badge-approved',  dot: '#10b981' },
  rejected:  { label: 'Rejected',  cls: 'badge-rejected',  dot: '#f43f5e' },
  archived:  { label: 'Archived',  cls: 'badge-archived',  dot: '#6b7280' },
}

/* ── Mini 3D orb per stat card ── */
function StatOrb({ color }: { color: string }) {
  return (
    <Canvas style={{ width: 72, height: 72 }} camera={{ position: [0, 0, 2.5] }}>
      <ambientLight intensity={0.4} />
      <pointLight position={[3, 3, 3]} intensity={2} color={color} />
      <Float speed={3} rotationIntensity={1} floatIntensity={0.8}>
        <Sphere args={[0.75, 48, 48]}>
          <MeshDistortMaterial
            color={color}
            distort={0.35}
            speed={2.5}
            roughness={0.1}
            metalness={0.7}
          />
        </Sphere>
      </Float>
    </Canvas>
  )
}

/* ── Asset card 3D preview ── */
function AssetPreview({ index }: { index: number }) {
  const palette = [
    ['#6366f1', '#8b5cf6'],
    ['#06b6d4', '#0ea5e9'],
    ['#10b981', '#14b8a6'],
    ['#f59e0b', '#f97316'],
    ['#f43f5e', '#ec4899'],
    ['#8b5cf6', '#d946ef'],
  ]
  const [c1, c2] = palette[index % palette.length]
  return (
    <Canvas style={{ width: '100%', height: '100%' }} camera={{ position: [0, 0, 3] }}>
      <ambientLight intensity={0.3} />
      <pointLight position={[4, 4, 4]} intensity={2} color={c1} />
      <pointLight position={[-4, -4, -4]} intensity={1.5} color={c2} />
      <Float speed={1.8} rotationIntensity={0.6} floatIntensity={0.5}>
        <mesh rotation={[0.4, 0.6, 0.2]}>
          <octahedronGeometry args={[0.9, 0]} />
          <meshStandardMaterial color={c1} metalness={0.8} roughness={0.1} />
        </mesh>
      </Float>
      <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={1.5} />
    </Canvas>
  )
}

/* ── Stat card ── */
function StatCard({
  label, value, icon: Icon, color, orbColor, delay,
}: { label: string; value: number; icon: React.ElementType; color: string; orbColor: string; delay: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ scale: 1.025, y: -2 }}
      className="glass-card"
      style={{ padding: '20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'default' }}
    >
      <div>
        <p style={{ fontSize: '0.75rem', color: '#6b7a99', fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 8 }}>
          {label}
        </p>
        <p style={{ fontSize: '2.4rem', fontWeight: 800, color: '#f0f4ff', lineHeight: 1, letterSpacing: '-0.03em' }}>
          {value}
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 8 }}>
          <TrendingUp size={12} style={{ color }} />
          <span style={{ fontSize: '0.72rem', color, fontWeight: 600 }}>Active</span>
        </div>
      </div>
      <div style={{ width: 72, height: 72, flexShrink: 0 }}>
        <StatOrb color={orbColor} />
      </div>
    </motion.div>
  )
}

const FILTERS = ['All', 'Draft', 'In Review', 'Approved', 'Archived']

export default function Dashboard() {
  const [activeFilter, setActiveFilter] = useState('All')

  const { data: assets, isLoading } = useQuery<Asset[]>({
    queryKey: ['assets'],
    queryFn: async () => {
      const { data } = await api.get('/assets')
      return data
    },
  })

  const stats = {
    total:    assets?.length || 0,
    inReview: assets?.filter(a => a.status === 'in_review').length || 0,
    approved: assets?.filter(a => a.status === 'approved').length || 0,
  }

  const filtered = assets?.filter(a => {
    if (activeFilter === 'All') return true
    return a.status === activeFilter.toLowerCase().replace(' ', '_')
  }) || []

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      style={{ maxWidth: 1200, margin: '0 auto' }}
    >
      {/* Page header */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28 }}
      >
        <div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: '#f0f4ff', letterSpacing: '-0.03em', lineHeight: 1.15 }}>
            Asset <span className="gradient-text">Dashboard</span>
          </h1>
          <p style={{ color: '#6b7a99', marginTop: 6, fontSize: '0.875rem' }}>
            Track, review, and manage your design assets across teams
          </p>
        </div>
        <Link to="/upload">
          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            className="btn-primary"
            style={{ gap: 8 }}
          >
            <Upload size={16} />
            Upload Asset
          </motion.button>
        </Link>
      </motion.div>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 28 }}>
        <StatCard label="Total Assets"  value={stats.total}    icon={Layers}       color="#818cf8" orbColor="#6366f1" delay={0.05} />
        <StatCard label="In Review"     value={stats.inReview} icon={Clock}        color="#fbbf24" orbColor="#f59e0b" delay={0.12} />
        <StatCard label="Approved"      value={stats.approved} icon={CheckCircle}  color="#34d399" orbColor="#10b981" delay={0.19} />
      </div>

      {/* Assets section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25, duration: 0.45 }}
        className="glass-card"
        style={{ padding: '24px 24px 28px' }}
      >
        {/* Section header + filters */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#e2e8f0', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Archive size={18} style={{ color: '#818cf8' }} />
            Recent Assets
          </h2>

          <div style={{ display: 'flex', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 8, padding: '4px 8px' }}>
              <Filter size={13} style={{ color: '#6b7a99' }} />
              {FILTERS.map(f => (
                <button
                  key={f}
                  onClick={() => setActiveFilter(f)}
                  style={{
                    padding: '4px 10px', borderRadius: 6, fontSize: '0.75rem', fontWeight: 600,
                    cursor: 'pointer', transition: 'all 0.15s', border: 'none',
                    background: activeFilter === f ? 'rgba(99,102,241,0.2)' : 'transparent',
                    color: activeFilter === f ? '#818cf8' : '#6b7a99',
                  }}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>

        {isLoading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 240, gap: 12 }}>
            {[0,1,2].map(i => (
              <motion.div
                key={i}
                animate={{ scale: [1, 1.3, 1], opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
                style={{ width: 10, height: 10, borderRadius: '50%', background: '#6366f1' }}
              />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
            <AnimatePresence mode="popLayout">
              {filtered.slice(0, 6).map((asset, index) => {
                const cfg = STATUS_CFG[asset.status] || STATUS_CFG.draft
                return (
                  <motion.div
                    key={asset.id}
                    layout
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.88 }}
                    transition={{ delay: index * 0.05, duration: 0.35 }}
                    whileHover={{ y: -4, scale: 1.015 }}
                    style={{ cursor: 'pointer' }}
                  >
                    <Link to={`/asset/${asset.id}`} style={{ textDecoration: 'none', display: 'block' }}>
                      <div style={{
                        background: 'rgba(255,255,255,0.025)',
                        border: '1px solid rgba(255,255,255,0.07)',
                        borderRadius: 14, overflow: 'hidden',
                        transition: 'border-color 0.2s, box-shadow 0.2s',
                      }}
                        onMouseEnter={e => {
                          const el = e.currentTarget as HTMLElement
                          el.style.borderColor = 'rgba(99,102,241,0.3)'
                          el.style.boxShadow = '0 0 30px rgba(99,102,241,0.1)'
                        }}
                        onMouseLeave={e => {
                          const el = e.currentTarget as HTMLElement
                          el.style.borderColor = 'rgba(255,255,255,0.07)'
                          el.style.boxShadow = 'none'
                        }}
                      >
                        {/* 3D preview area */}
                        <div style={{
                          height: 160,
                          background: 'linear-gradient(135deg, #0a0f1e 0%, #0e1320 100%)',
                          position: 'relative'
                        }}>
                          <AssetPreview index={index} />
                          <div style={{
                            position: 'absolute', top: 10, right: 10,
                            padding: '3px 8px', borderRadius: 6,
                            fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase',
                          }} className={cfg.cls}>
                            <span style={{
                              display: 'inline-block', width: 5, height: 5, borderRadius: '50%',
                              background: cfg.dot, marginRight: 5, verticalAlign: 'middle',
                            }} />
                            {cfg.label}
                          </div>
                        </div>

                        {/* Card body */}
                        <div style={{ padding: '14px 16px' }}>
                          <h3 style={{ fontWeight: 700, fontSize: '0.9rem', color: '#e2e8f0', marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {asset.name}
                          </h3>
                          <p style={{ fontSize: '0.78rem', color: '#6b7a99', lineHeight: 1.5, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' as const }}>
                            {asset.description}
                          </p>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
                            <span style={{ fontSize: '0.72rem', color: '#4b566b', fontWeight: 500 }}>
                              {asset.team}
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#818cf8', fontSize: '0.72rem', fontWeight: 600 }}>
                              View <ArrowUpRight size={12} />
                            </div>
                          </div>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <Archive size={24} style={{ color: '#818cf8' }} />
            </div>
            <p style={{ color: '#6b7a99', fontSize: '0.9rem' }}>No assets match this filter.</p>
            <Link to="/upload" style={{ color: '#818cf8', fontSize: '0.85rem', marginTop: 8, display: 'inline-block', fontWeight: 600 }}>
              Upload your first asset →
            </Link>
          </div>
        )}
      </motion.div>
    </motion.div>
  )
}
