import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload as UploadIcon, X, FileText, Image as ImageIcon, CheckCircle, Sparkles } from 'lucide-react'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import api from '@/lib/api'

const TEAMS = [
  'Footwear Innovation', 'Footwear Design', 'Apparel Design',
  'Digital Experience', 'Brand Identity', 'Materials Research',
]

export default function Upload() {
  const navigate = useNavigate()
  const [files, setFiles]           = useState<File[]>([])
  const [name, setName]             = useState('')
  const [description, setDescription] = useState('')
  const [team, setTeam]             = useState('')
  const [tags, setTags]             = useState<string[]>([])
  const [tagInput, setTagInput]     = useState('')
  const [dragging, setDragging]     = useState(false)

  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const { data } = await api.post('/assets/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      return data
    },
    onSuccess: () => navigate('/'),
  })

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    setFiles(prev => [...prev, ...Array.from(e.dataTransfer.files)])
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) =>
    setFiles(prev => [...prev, ...Array.from(e.target.files || [])])

  const addTag = () => {
    const t = tagInput.trim()
    if (t && !tags.includes(t)) { setTags(prev => [...prev, t]); setTagInput('') }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const fd = new FormData()
    if (files.length > 0) fd.append('file', files[0])
    fd.append('name', name)
    fd.append('description', description)
    fd.append('team', team)
    fd.append('tags', JSON.stringify(tags))
    uploadMutation.mutate(fd)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      style={{ maxWidth: 780, margin: '0 auto' }}
    >
      {/* Page header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#f0f4ff', letterSpacing: '-0.025em', marginBottom: 6 }}>
          Upload <span className="gradient-text">Design Asset</span>
        </h1>
        <p style={{ color: '#6b7a99', fontSize: '0.875rem' }}>
          Submit your design files into the workflow. They'll start as <b style={{ color: '#8b95b0' }}>Draft</b> and move through review stages.
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* Drop zone */}
        <motion.div
          animate={{
            borderColor: dragging ? 'rgba(99,102,241,0.6)' : files.length > 0 ? 'rgba(16,185,129,0.4)' : 'rgba(255,255,255,0.08)',
            boxShadow: dragging ? '0 0 30px rgba(99,102,241,0.2)' : 'none',
          }}
          transition={{ duration: 0.2 }}
          style={{
            border: '2px dashed rgba(255,255,255,0.08)',
            borderRadius: 16, padding: '40px 24px',
            textAlign: 'center', cursor: 'pointer',
            background: dragging ? 'rgba(99,102,241,0.06)' : 'rgba(255,255,255,0.02)',
            transition: 'background 0.2s',
          }}
          onDragOver={e => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleFileDrop}
          onClick={() => document.getElementById('file-input')?.click()}
        >
          <motion.div
            animate={{ y: dragging ? -6 : 0 }}
            transition={{ type: 'spring', stiffness: 400 }}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}
          >
            <div style={{
              width: 56, height: 56, borderRadius: 14,
              background: 'linear-gradient(135deg,rgba(99,102,241,0.15),rgba(139,92,246,0.1))',
              border: '1px solid rgba(99,102,241,0.25)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <UploadIcon size={24} style={{ color: '#818cf8' }} />
            </div>
            <div>
              <p style={{ color: '#c4cde0', fontWeight: 600, fontSize: '0.9rem', marginBottom: 3 }}>
                {dragging ? 'Drop files here' : 'Drag & drop files, or click to browse'}
              </p>
              <p style={{ color: '#4b566b', fontSize: '0.78rem' }}>
                PNG, JPG, PDF, AI, Sketch, Figma files supported
              </p>
            </div>
          </motion.div>
          <input id="file-input" type="file" multiple className="hidden" onChange={handleFileSelect} />
        </motion.div>

        {/* File list */}
        <AnimatePresence>
          {files.length > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {files.map((file, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 16 }}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '10px 14px', borderRadius: 10,
                    background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {file.type.startsWith('image/') ? <ImageIcon size={18} style={{ color: '#34d399' }} /> : <FileText size={18} style={{ color: '#818cf8' }} />}
                    <span style={{ fontSize: '0.85rem', color: '#c4cde0', fontWeight: 500 }}>{file.name}</span>
                    <span style={{ fontSize: '0.75rem', color: '#6b7a99' }}>({(file.size / 1048576).toFixed(2)} MB)</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <CheckCircle size={16} style={{ color: '#34d399' }} />
                    <button type="button" onClick={() => setFiles(prev => prev.filter((_, j) => j !== i))}
                      style={{ padding: 4, borderRadius: 6, background: 'transparent', border: 'none', color: '#6b7a99', cursor: 'pointer' }}>
                      <X size={16} />
                    </button>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Form fields */}
        <div className="glass-card" style={{ padding: '24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#8b95b0', marginBottom: 6, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Asset Name *</label>
            <input type="text" value={name} onChange={e => setName(e.target.value)} className="input-field" placeholder="e.g. Air Concept – Spring 26" required />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#8b95b0', marginBottom: 6, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Team *</label>
            <select value={team} onChange={e => setTeam(e.target.value)} className="input-field" required style={{ cursor: 'pointer' }}>
              <option value="" style={{ background: '#0e1320' }}>Select a team…</option>
              {TEAMS.map(t => <option key={t} value={t} style={{ background: '#0e1320' }}>{t}</option>)}
            </select>
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#8b95b0', marginBottom: 6, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Description *</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} className="input-field" rows={4} placeholder="Describe the design asset, its purpose, and key design decisions…" required style={{ resize: 'vertical' }} />
          </div>
        </div>

        {/* Tags */}
        <div className="glass-card" style={{ padding: '20px 24px' }}>
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#8b95b0', marginBottom: 10, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            <Sparkles size={13} style={{ display: 'inline', marginRight: 5 }} />
            Tags
          </label>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <input
              type="text" value={tagInput} onChange={e => setTagInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTag())}
              className="input-field" placeholder="Add a tag and press Enter" style={{ flex: 1 }}
            />
            <motion.button type="button" onClick={addTag} whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
              className="btn-secondary" style={{ flexShrink: 0 }}>
              Add
            </motion.button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <AnimatePresence>
              {tags.map(tag => (
                <motion.span
                  key={tag}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.7 }}
                  style={{ padding: '4px 10px', borderRadius: 20, background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)', color: '#a5b4fc', fontSize: '0.78rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  #{tag}
                  <button type="button" onClick={() => setTags(prev => prev.filter(t => t !== tag))}
                    style={{ background: 'none', border: 'none', color: '#818cf8', cursor: 'pointer', display: 'flex', padding: 0 }}>
                    <X size={12} />
                  </button>
                </motion.span>
              ))}
            </AnimatePresence>
          </div>
        </div>

        {/* Submit / Cancel */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <motion.button type="button" onClick={() => navigate('/')} whileHover={{ scale: 1.02 }} className="btn-secondary">
            Cancel
          </motion.button>
          <motion.button
            type="submit"
            disabled={uploadMutation.isPending || files.length === 0 || !name || !team}
            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            className="btn-primary"
          >
            {uploadMutation.isPending ? (
              <><motion.span animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }} style={{ display: 'inline-block' }}>⟳</motion.span> Uploading…</>
            ) : (
              <><UploadIcon size={15} /> Upload Asset</>
            )}
          </motion.button>
        </div>
      </form>
    </motion.div>
  )
}
