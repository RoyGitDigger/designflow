import React, { useEffect, useRef, useState } from 'react'

export default function VueMfeWrapper() {
  const containerRef = useRef<HTMLDivElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let unmountFn: (() => void) | null = null

    if (!containerRef.current) return

    // Dynamically load the federated module
    import('notificationCenter/NotificationCenter')
      .then((module) => {
        setLoading(false)
        if (module && typeof module.mount === 'function') {
          const result = module.mount(containerRef.current)
          if (result && typeof result.unmount === 'function') {
            unmountFn = result.unmount
          }
        } else {
          setError('Module mounted failed: mount function not found.')
        }
      })
      .catch((err) => {
        setLoading(false)
        setError('Federation remote loading failed.')
        console.error('Failed to load Vue MFE:', err)
      })

    return () => {
      if (unmountFn) {
        unmountFn()
      }
    }
  }, [])

  if (error) {
    return (
      <div className="text-xs text-red-500 p-2 border border-red-200 bg-red-50 rounded">
        {error}
      </div>
    )
  }

  return (
    <div className="relative flex items-center">
      {loading && (
        <div className="w-8 h-8 rounded-full border-2 border-slate-200 border-t-primary-600 animate-spin" />
      )}
      <div ref={containerRef} className={loading ? 'hidden' : 'block'} />
    </div>
  )
}
