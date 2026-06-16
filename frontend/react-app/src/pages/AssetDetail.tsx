import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft, Download, Share2, MessageSquare, Clock,
  CheckCircle, Archive, Send, ShieldAlert,
  ArrowRight, FileText, CheckCircle2, XCircle, Cpu, Sparkles
} from 'lucide-react'
import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Float, Environment, MeshTransmissionMaterial, RoundedBox } from '@react-three/drei'
import { Asset, Comment } from '@/types'
import api from '@/lib/api'
import { useStore } from '@/store/useStore'

/* ─── 3D Sneaker (geometric abstract) ─── */
interface ModelColors { sole: string; body: string; accent: string; roughness: number; metalness: number }

function SneakerModel({ colors }: { colors: ModelColors }) {
  return (
    <Float speed={1.4} rotationIntensity={0.35} floatIntensity={0.4}>
      <group rotation={[0.15, -0.55, 0]}>
        {/* Sole */}
        <mesh position={[0, -0.42, 0]}>
          <boxGeometry args={[2.1, 0.18, 0.82]} />
          <meshStandardMaterial color={colors.sole} roughness={0.75} metalness={0.25} />
        </mesh>
        {/* Midsole wedge */}
        <mesh position={[-0.35, -0.22, 0]}>
          <boxGeometry args={[1.4, 0.22, 0.76]} />
          <meshStandardMaterial color={colors.accent} roughness={0.5} metalness={0.3} />
        </mesh>
        {/* Upper body */}
        <mesh position={[-0.1, 0.06, 0]}>
          <boxGeometry args={[1.55, 0.55, 0.68]} />
          <meshStandardMaterial color={colors.body} roughness={colors.roughness} metalness={colors.metalness} />
        </mesh>
        {/* Toe box */}
        <mesh position={[-0.78, -0.02, 0]}>
          <boxGeometry args={[0.55, 0.38, 0.64]} />
          <meshStandardMaterial color={colors.body} roughness={colors.roughness + 0.1} metalness={colors.metalness} />
        </mesh>
        {/* Heel counter */}
        <mesh position={[0.65, 0.04, 0]}>
          <cylinderGeometry args={[0.28, 0.3, 0.5, 20]} />
          <meshStandardMaterial color={colors.accent} roughness={0.45} metalness={0.15} />
        </mesh>
        {/* Side stripe L */}
        <mesh position={[-0.08, 0.08, 0.35]} rotation={[0.08, 0, 0]}>
          <boxGeometry args={[0.85, 0.09, 0.04]} />
          <meshStandardMaterial color={colors.accent} roughness={0.25} metalness={0.85} />
        </mesh>
        {/* Side stripe R */}
        <mesh position={[-0.08, 0.08, -0.35]} rotation={[-0.08, 0, 0]}>
          <boxGeometry args={[0.85, 0.09, 0.04]} />
          <meshStandardMaterial color={colors.accent} roughness={0.25} metalness={0.85} />
        </mesh>
        {/* Lace row dots */}
        {[-0.4, -0.15, 0.1, 0.35].map((x, i) => (
          <mesh key={i} position={[x, 0.32, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.72, 8]} />
            <meshStandardMaterial color={colors.accent} roughness={0.3} metalness={0.6} />
          </mesh>
        ))}
      </group>
    </Float>
  )
}

const COLORWAYS = [
  { name: 'Infrared',       sole: '#ef4444', body: '#f8fafc', accent: '#0f172a', roughness: 0.4, metalness: 0.1 },
  { name: 'Volt Trail',     sole: '#84cc16', body: '#0f172a', accent: '#ffffff', roughness: 0.2, metalness: 0.5 },
  { name: 'Cobalt Ocean',   sole: '#3b82f6', body: '#e2e8f0', accent: '#1e3a5f', roughness: 0.3, metalness: 0.7 },
  { name: 'Stealth Black',  sole: '#1e293b', body: '#020617', accent: '#475569', roughness: 0.1, metalness: 0.9 },
  { name: 'Coral Dusk',     sole: '#fb923c', body: '#fef3c7', accent: '#9f1239', roughness: 0.35, metalness: 0.15 },
  { name: 'Indigo Glow',    sole: '#6366f1', body: '#0e0d1f', accent: '#a5b4fc', roughness: 0.05, metalness: 0.95 },
]

/* ─── Status config ─── */
const STATUS_CFG: Record<string, { cls: string; label: string; dot: string }> = {
  draft:     { cls: 'badge-draft',     label: 'Draft',     dot: '#64748b' },
  in_review: { cls: 'badge-in_review', label: 'In Review', dot: '#f59e0b' },
  approved:  { cls: 'badge-approved',  label: 'Approved',  dot: '#10b981' },
  rejected:  { cls: 'badge-rejected',  label: 'Rejected',  dot: '#f43f5e' },
  archived:  { cls: 'badge-archived',  label: 'Archived',  dot: '#6b7280' },
}

const WORKFLOW_STEPS = [
  { key: 'draft',     label: 'Draft',     Icon: FileText  },
  { key: 'in_review', label: 'In Review', Icon: Clock     },
  { key: 'approved',  label: 'Approved',  Icon: CheckCircle2 },
  { key: 'archived',  label: 'Archived',  Icon: Archive   },
]

export default function AssetDetail() {
  const { id }       = useParams<{ id: string }>()
  const queryClient  = useQueryClient()
  const currentUser  = useStore(s => s.user)

  const [commentText,    setCommentText]    = useState('')
  const [activeColorway, setActiveColorway] = useState(COLORWAYS[0])
  const [workflowLogs,   setWorkflowLogs]   = useState<string[]>([])

  const { data: asset, isLoading } = useQuery<Asset>({
    queryKey: ['asset', id],
    queryFn: async () => { const { data } = await api.get(`/assets/${id}`); return data },
    enabled: !!id,
  })

  const { data: commentsList, isLoading: commentsLoading } = useQuery<Comment[]>({
    queryKey: ['comments', id],
    queryFn: async () => { const { data } = await api.get(`/assets/${id}/comments`); return data },
    enabled: !!id,
  })

  const statusMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      setWorkflowLogs(prev => [...prev, `[StepFn] Initiating workflow → ${newStatus.toUpperCase()}`])
      const { data } = await api.patch(`/assets/${id}`, { status: newStatus })
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['asset', id] })
      queryClient.invalidateQueries({ queryKey: ['assets'] })
      setWorkflowLogs(prev => [...prev, `[StepFn] Transition complete. Notification dispatched via SNS → SQS.`])
      setTimeout(() => setWorkflowLogs([]), 7000)
    },
  })

  const commentMutation = useMutation({
    mutationFn: async (content: string) => {
      const { data } = await api.post(`/assets/${id}/comments`, { content, userName: currentUser?.name || 'Anonymous' })
      return data
    },
    onSuccess: () => {
      setCommentText('')
      queryClient.invalidateQueries({ queryKey: ['comments', id] })
    },
  })

  if (isLoading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 10 }}>
      {[0, 1, 2].map(i => (
        <motion.div key={i} animate={{ scale: [1, 1.5, 1], opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
          style={{ width: 10, height: 10, borderRadius: '50%', background: '#6366f1' }} />
      ))}
    </div>
  )

  if (!asset) return (
    <div style={{ textAlign: 'center', padding: '80px 0' }}>
      <ShieldAlert size={52} style={{ color: '#f43f5e', margin: '0 auto 16px' }} />
      <h2 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#f0f4ff' }}>Asset Not Found</h2>
      <Link to="/" style={{ color: '#818cf8', marginTop: 8, display: 'inline-block' }}>← Return to Dashboard</Link>
    </div>
  )

  const cfg = STATUS_CFG[asset.status] || STATUS_CFG.draft
  const currentStepIndex = WORKFLOW_STEPS.findIndex(s => s.key === asset.status)

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ maxWidth: 1280, margin: '0 auto' }}>

      {/* ── Topbar ── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24, gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
          <Link to="/" style={{ marginTop: 4, padding: 8, borderRadius: 9, border: '1px solid rgba(255,255,255,0.07)', background: 'rgba(255,255,255,0.04)', color: '#6b7a99', display: 'flex', alignItems: 'center', transition: 'all 0.15s' }}>
            <ArrowLeft size={18} />
          </Link>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 6 }}>
              <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: '#f0f4ff', letterSpacing: '-0.025em', lineHeight: 1.2 }}>
                {asset.name}
              </h1>
              <span style={{ padding: '3px 10px', borderRadius: 6, fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 5 }}
                className={cfg.cls}>
                <span style={{ width: 5, height: 5, borderRadius: '50%', background: cfg.dot, display: 'inline-block' }} />
                {cfg.label}
              </span>
            </div>
            <p style={{ color: '#6b7a99', fontSize: '0.85rem', maxWidth: 560, lineHeight: 1.6 }}>{asset.description}</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
          <button className="btn-secondary" style={{ gap: 7, fontSize: '0.8rem' }}><Download size={15} /> Download</button>
          <button className="btn-secondary" style={{ gap: 7, fontSize: '0.8rem' }}><Share2 size={15} /> Share</button>
        </div>
      </div>

      {/* ── Main grid ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20, marginBottom: 20 }}>

        {/* Left: 3D viewer + colorways + workflow logs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* 3D Canvas */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            style={{
              borderRadius: 16, overflow: 'hidden',
              border: '1px solid rgba(255,255,255,0.07)',
              position: 'relative',
            }}
          >
            {/* Canvas bg */}
            <div style={{
              height: 380,
              background: 'radial-gradient(ellipse at 30% 40%, rgba(99,102,241,0.12) 0%, rgba(8,11,20,0.95) 65%)',
              position: 'relative',
            }}>
              <Canvas camera={{ position: [0, 0, 3.8] }}>
                <ambientLight intensity={0.4} />
                <pointLight position={[8, 8, 8]} intensity={2.5} color={activeColorway.accent} />
                <pointLight position={[-8, -8, 8]} intensity={1.2} color={activeColorway.sole} />
                <spotLight position={[0, 12, 0]} intensity={1} angle={0.4} penumbra={1} color="#ffffff" />
                <Environment preset="studio" />
                <SneakerModel colors={activeColorway} />
                <OrbitControls enableDamping dampingFactor={0.05} minDistance={2.2} maxDistance={7} />
              </Canvas>

              {/* Overlay labels */}
              <div style={{ position: 'absolute', top: 14, left: 14, display: 'flex', gap: 8 }}>
                <span style={{ padding: '4px 10px', borderRadius: 6, background: 'rgba(8,11,20,0.75)', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(8px)', fontSize: '0.68rem', fontFamily: 'JetBrains Mono, monospace', color: '#818cf8', fontWeight: 500 }}>
                  3D SWATCH VISUALIZER
                </span>
                <span style={{ padding: '4px 10px', borderRadius: 6, background: 'rgba(8,11,20,0.75)', border: '1px solid rgba(16,185,129,0.2)', backdropFilter: 'blur(8px)', fontSize: '0.68rem', fontFamily: 'JetBrains Mono, monospace', color: '#34d399', fontWeight: 500 }}>
                  ● INTERACTIVE
                </span>
              </div>

              {/* Active colorway label */}
              <div style={{ position: 'absolute', bottom: 14, right: 14, padding: '5px 12px', borderRadius: 8, background: 'rgba(8,11,20,0.8)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(10px)' }}>
                <span style={{ fontSize: '0.72rem', color: '#c4cde0', fontWeight: 600 }}>{activeColorway.name}</span>
              </div>
            </div>

            {/* Colorway selector */}
            <div style={{ padding: '16px 20px', background: 'rgba(10,15,30,0.95)', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <p style={{ fontSize: '0.72rem', color: '#6b7a99', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 10 }}>
                <Sparkles size={12} style={{ display: 'inline', marginRight: 5 }} />
                Colorway Selection
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8 }}>
                {COLORWAYS.map(cw => (
                  <motion.button
                    key={cw.name}
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setActiveColorway(cw)}
                    style={{
                      padding: '10px 6px', borderRadius: 10, border: `2px solid ${activeColorway.name === cw.name ? '#818cf8' : 'rgba(255,255,255,0.07)'}`,
                      background: activeColorway.name === cw.name ? 'rgba(99,102,241,0.1)' : 'rgba(255,255,255,0.03)',
                      cursor: 'pointer', textAlign: 'center', transition: 'border-color 0.18s',
                      boxShadow: activeColorway.name === cw.name ? '0 0 16px rgba(99,102,241,0.25)' : 'none',
                    }}
                  >
                    <div style={{ display: 'flex', gap: 3, justifyContent: 'center', marginBottom: 6 }}>
                      {[cw.sole, cw.body, cw.accent].map((c, i) => (
                        <span key={i} style={{ width: 10, height: 10, borderRadius: '50%', background: c, border: '1px solid rgba(255,255,255,0.15)', display: 'block' }} />
                      ))}
                    </div>
                    <span style={{ fontSize: '0.6rem', color: '#8b95b0', fontWeight: 600, lineHeight: 1.3, display: 'block' }}>
                      {cw.name}
                    </span>
                  </motion.button>
                ))}
              </div>
            </div>
          </motion.div>

          {/* AWS Workflow log terminal */}
          <AnimatePresence>
            {workflowLogs.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="terminal"
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(16,185,129,0.15)', paddingBottom: 8, marginBottom: 8 }}>
                  <span style={{ color: '#f0f4ff', fontWeight: 700, fontSize: '0.72rem', letterSpacing: '0.1em' }}>▶ AWS EVENT STREAM</span>
                  <motion.span animate={{ opacity: [1, 0, 1] }} transition={{ duration: 1.2, repeat: Infinity }} style={{ color: '#34d399', fontSize: '0.7rem' }}>● LIVE</motion.span>
                </div>
                {workflowLogs.map((log, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} style={{ display: 'flex', gap: 8, padding: '2px 0' }}>
                    <span style={{ color: '#4b566b' }}>›</span>
                    <span style={{ color: '#34d399' }}>{log}</span>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right: workflow + meta panels */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Workflow state machine */}
          <div className="glass-card" style={{ padding: '20px' }}>
            <h3 style={{ fontWeight: 700, color: '#e2e8f0', fontSize: '0.95rem', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Cpu size={17} style={{ color: '#818cf8' }} />
              Workflow State Machine
            </h3>

            {/* Timeline */}
            <div style={{ position: 'relative', paddingLeft: 20 }}>
              <div style={{ position: 'absolute', left: 15, top: 4, bottom: 4, width: 2, background: 'rgba(255,255,255,0.06)', borderRadius: 2 }} />
              <div style={{ position: 'absolute', left: 15, top: 4, width: 2, background: 'linear-gradient(180deg,#6366f1,rgba(99,102,241,0))', borderRadius: 2, height: `${Math.min(100, (currentStepIndex / (WORKFLOW_STEPS.length - 1)) * 100)}%` }} />

              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                {WORKFLOW_STEPS.map((step, idx) => {
                  const isRejected = asset.status === 'rejected' && step.key === 'approved'
                  const StepIcon   = isRejected ? XCircle : step.Icon
                  const isCompleted = idx < currentStepIndex
                  const isActive    = idx === currentStepIndex

                  return (
                    <motion.div key={step.key} style={{ display: 'flex', gap: 14, alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
                      <motion.div
                        animate={isActive ? { boxShadow: ['0 0 0px rgba(99,102,241,0)', '0 0 14px rgba(99,102,241,0.5)', '0 0 0px rgba(99,102,241,0)'] } : {}}
                        transition={{ duration: 2, repeat: Infinity }}
                        style={{
                          width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          border: `2px solid ${isActive ? (isRejected ? '#f43f5e' : '#6366f1') : isCompleted ? '#6366f1' : 'rgba(255,255,255,0.1)'}`,
                          background: isActive ? (isRejected ? 'rgba(244,63,94,0.15)' : 'rgba(99,102,241,0.15)') : isCompleted ? '#6366f1' : 'rgba(255,255,255,0.04)',
                          color: isActive ? (isRejected ? '#f43f5e' : '#818cf8') : isCompleted ? '#fff' : '#4b566b',
                          marginLeft: -16,
                        }}
                      >
                        <StepIcon size={15} />
                      </motion.div>
                      <div>
                        <p style={{ fontWeight: 600, fontSize: '0.83rem', color: isActive ? '#f0f4ff' : '#8b95b0' }}>
                          {isRejected ? 'Rejected' : step.label}
                        </p>
                        <p style={{ fontSize: '0.7rem', color: '#4b566b', marginTop: 1 }}>
                          {isActive ? 'Current State' : isCompleted ? '✓ Completed' : 'Pending'}
                        </p>
                      </div>
                    </motion.div>
                  )
                })}
              </div>
            </div>

            {/* Actions */}
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: '0.7rem', color: '#6b7a99', padding: '6px 10px', background: 'rgba(255,255,255,0.03)', borderRadius: 7, display: 'flex', justifyContent: 'space-between' }}>
                <span>Role: <b style={{ color: '#c4cde0' }}>{currentUser?.role?.toUpperCase()}</b></span>
                <span>Team: <b style={{ color: '#c4cde0' }}>{currentUser?.team}</b></span>
              </div>

              {asset.status === 'draft' && (currentUser?.role === 'designer' || currentUser?.role === 'admin') && (
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  onClick={() => statusMutation.mutate('in_review')}
                  disabled={statusMutation.isPending}
                  className="btn-primary" style={{ width: '100%', justifyContent: 'center', gap: 7 }}>
                  {statusMutation.isPending ? 'Invoking…' : 'Submit for Review'} <ArrowRight size={15} />
                </motion.button>
              )}

              {asset.status === 'in_review' && (currentUser?.role === 'reviewer' || currentUser?.role === 'admin') && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                    onClick={() => statusMutation.mutate('approved')}
                    disabled={statusMutation.isPending}
                    style={{ padding: '10px', borderRadius: 10, background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)', color: '#34d399', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, transition: 'all 0.15s' }}>
                    <CheckCircle size={14} /> Approve
                  </motion.button>
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                    onClick={() => statusMutation.mutate('rejected')}
                    disabled={statusMutation.isPending}
                    style={{ padding: '10px', borderRadius: 10, background: 'rgba(244,63,94,0.12)', border: '1px solid rgba(244,63,94,0.25)', color: '#fb7185', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, transition: 'all 0.15s' }}>
                    <XCircle size={14} /> Reject
                  </motion.button>
                </div>
              )}

              {(asset.status === 'approved' || asset.status === 'rejected') && (
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  onClick={() => statusMutation.mutate('archived')}
                  disabled={statusMutation.isPending}
                  className="btn-secondary" style={{ width: '100%', justifyContent: 'center', gap: 7 }}>
                  <Archive size={14} /> {statusMutation.isPending ? 'Archiving…' : 'Archive Asset'}
                </motion.button>
              )}

              {asset.status === 'draft' && currentUser?.role === 'reviewer' && (
                <p style={{ fontSize: '0.72rem', color: '#f59e0b', textAlign: 'center', padding: '6px 10px', background: 'rgba(245,158,11,0.08)', borderRadius: 7, border: '1px solid rgba(245,158,11,0.15)' }}>
                  Designer must submit this draft first.
                </p>
              )}
              {asset.status === 'in_review' && currentUser?.role === 'designer' && (
                <p style={{ fontSize: '0.72rem', color: '#fbbf24', textAlign: 'center', padding: '6px 10px', background: 'rgba(245,158,11,0.08)', borderRadius: 7, border: '1px solid rgba(245,158,11,0.15)' }}>
                  Awaiting Reviewer decision…
                </p>
              )}
              {asset.status === 'archived' && (
                <p style={{ fontSize: '0.72rem', color: '#6b7a99', textAlign: 'center', padding: '6px 10px', background: 'rgba(255,255,255,0.03)', borderRadius: 7 }}>
                  Workflow finalized. Asset archived.
                </p>
              )}
            </div>
          </div>

          {/* Asset metadata */}
          <div className="glass-card" style={{ padding: '18px 20px' }}>
            <h3 style={{ fontWeight: 700, color: '#e2e8f0', fontSize: '0.85rem', marginBottom: 14 }}>Asset Details</h3>
            {[
              ['File Type', asset.fileType],
              ['File Size', asset.fileSize ? `${(asset.fileSize / 1048576).toFixed(2)} MB` : 'N/A'],
              ['Version', `v${asset.version}`],
              ['Team', asset.team],
              ['Created', new Date(asset.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })],
              ['Creator', asset.createdBy],
            ].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                <span style={{ fontSize: '0.78rem', color: '#6b7a99' }}>{k}</span>
                <span style={{ fontSize: '0.78rem', color: '#c4cde0', fontWeight: 600, textAlign: 'right', maxWidth: '60%', wordBreak: 'break-all' }}>{v}</span>
              </div>
            ))}
          </div>

          {/* Tags */}
          {asset.tags && asset.tags.length > 0 && (
            <div className="glass-card" style={{ padding: '16px 20px' }}>
              <h3 style={{ fontWeight: 700, color: '#e2e8f0', fontSize: '0.85rem', marginBottom: 12 }}>Tags</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {asset.tags.map(tag => (
                  <span key={tag} style={{ padding: '3px 10px', borderRadius: 20, background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)', color: '#a5b4fc', fontSize: '0.72rem', fontWeight: 600 }}>
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Comments section ── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="glass-card"
        style={{ padding: '24px' }}
      >
        <h2 style={{ fontWeight: 700, color: '#e2e8f0', fontSize: '1rem', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
          <MessageSquare size={18} style={{ color: '#818cf8' }} />
          Collaboration &amp; Comments
          {commentsList && <span style={{ padding: '1px 8px', borderRadius: 20, background: 'rgba(99,102,241,0.12)', color: '#818cf8', fontSize: '0.72rem', fontWeight: 700, marginLeft: 4 }}>{commentsList.length}</span>}
        </h2>

        {/* Comment list */}
        <div style={{ maxHeight: 320, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
          {commentsLoading ? (
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', padding: '20px 0' }}>
              {[0, 1, 2].map(i => (
                <motion.div key={i} animate={{ scale: [1, 1.4, 1], opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
                  style={{ width: 8, height: 8, borderRadius: '50%', background: '#6366f1' }} />
              ))}
            </div>
          ) : commentsList && commentsList.length > 0 ? (
            commentsList.map((c, i) => (
              <motion.div key={c.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                style={{ display: 'flex', gap: 12 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
                  background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.7rem', fontWeight: 700, color: '#fff',
                }}>
                  {c.userName.split(' ').map((n: string) => n[0]).join('')}
                </div>
                <div style={{ flex: 1, background: 'rgba(255,255,255,0.03)', borderRadius: 10, padding: '10px 14px', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                    <span style={{ fontWeight: 600, fontSize: '0.82rem', color: '#e2e8f0' }}>{c.userName}</span>
                    <span style={{ fontSize: '0.7rem', color: '#4b566b' }}>{new Date(c.createdAt).toLocaleString()}</span>
                  </div>
                  <p style={{ fontSize: '0.82rem', color: '#8b95b0', lineHeight: 1.6 }}>{c.content}</p>
                </div>
              </motion.div>
            ))
          ) : (
            <div style={{ textAlign: 'center', padding: '28px 0', color: '#4b566b', fontSize: '0.85rem' }}>
              No comments yet — start the conversation below.
            </div>
          )}
        </div>

        {/* New comment input */}
        <div style={{ display: 'flex', gap: 12, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.05)' }}>
          <div style={{
            width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
            background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.7rem', fontWeight: 700, color: '#fff',
          }}>
            {currentUser?.name ? currentUser.name.split(' ').map(n => n[0]).join('') : 'U'}
          </div>
          <div style={{ flex: 1 }}>
            <textarea
              value={commentText}
              onChange={e => setCommentText(e.target.value)}
              placeholder="Add feedback, annotations, or questions…"
              className="input-field"
              rows={3}
              style={{ resize: 'none', marginBottom: 10, display: 'block', width: '100%' }}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  if (commentText.trim()) commentMutation.mutate(commentText)
                }
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <motion.button
                whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                onClick={() => commentText.trim() && commentMutation.mutate(commentText)}
                disabled={commentMutation.isPending || !commentText.trim()}
                className="btn-primary"
                style={{ gap: 7, fontSize: '0.82rem' }}
              >
                <Send size={14} />
                {commentMutation.isPending ? 'Posting…' : 'Post Comment'}
              </motion.button>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
