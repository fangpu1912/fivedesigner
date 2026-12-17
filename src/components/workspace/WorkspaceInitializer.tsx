import { useEffect, useState } from 'react'

import { Loader2, CheckCircle, AlertCircle } from 'lucide-react'

import { workspaceService } from '@/services/workspace'

interface WorkspaceInitializerProps {
  onInitialized?: () => void
}

export function WorkspaceInitializer({ onInitialized }: WorkspaceInitializerProps) {
  const [status, setStatus] = useState<'initializing' | 'success' | 'error'>('initializing')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const init = async () => {
      try {
        setStatus('initializing')
        await workspaceService.initialize()
        setStatus('success')
        onInitialized?.()
      } catch (err) {
        setStatus('error')
        setError(err instanceof Error ? err.message : 'Failed to initialize workspace')
      }
    }

    init()
  }, [onInitialized])

  if (status === 'success') {
    return (
      <div className="flex items-center gap-2 text-sm text-green-600">
        <CheckCircle className="w-4 h-4" />
        <span>工作目录已就绪</span>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="flex items-center gap-2 text-sm text-red-600">
        <AlertCircle className="w-4 h-4" />
        <span>工作目录初始化失败: {error}</span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <Loader2 className="w-4 h-4 animate-spin" />
      <span>正在初始化工作目录...</span>
    </div>
  )
}
