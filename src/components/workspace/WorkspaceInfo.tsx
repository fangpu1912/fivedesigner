import { useEffect, useState } from 'react'

import { appDataDir } from '@tauri-apps/api/path'
import { FolderOpen, Copy, Check, FolderInput, RotateCcw, AlertTriangle } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/useToast'
import { workspaceService } from '@/services/workspace'

export function WorkspaceInfo() {
  const [workspacePath, setWorkspacePath] = useState<string>('')
  const [defaultPath, setDefaultPath] = useState<string>('')
  const [isCustom, setIsCustom] = useState(false)
  const [copied, setCopied] = useState(false)
  const [showResetDialog, setShowResetDialog] = useState(false)
  const { toast } = useToast()

  // 加载工作目录路径
  const loadPath = async () => {
    try {
      const path = await workspaceService.getWorkspacePath()
      const defaultP = await appDataDir()
      const custom = await workspaceService.isCustomWorkspace()
      setWorkspacePath(path)
      setDefaultPath(defaultP)
      setIsCustom(custom)
    } catch (error) {
      console.error('Failed to get workspace path:', error)
    }
  }

  useEffect(() => {
    loadPath()
  }, [])

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText(workspacePath)
      setCopied(true)
      toast({ title: '路径已复制到剪贴板' })
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      toast({ title: '复制失败', variant: 'destructive' })
    }
  }

  const handleOpenFolder = async () => {
    try {
      const { open } = await import('@tauri-apps/plugin-dialog')
      await open({
        directory: true,
        defaultPath: workspacePath,
      })
    } catch (error) {
      toast({ title: '无法打开文件夹', variant: 'destructive' })
    }
  }

  const handleSelectFolder = async () => {
    try {
      const { open } = await import('@tauri-apps/plugin-dialog')
      const selected = await open({
        directory: true,
        defaultPath: workspacePath,
        title: '选择工作目录',
      })

      if (selected && typeof selected === 'string') {
        // 检查是否选择了与当前相同的目录
        if (selected === workspacePath) {
          toast({ title: '提示', description: '选择的目录与当前工作目录相同' })
          return
        }

        // 检查是否选择了默认目录
        if (selected === defaultPath) {
          toast({ title: '提示', description: '选择的是默认目录，将重置为默认设置' })
          await workspaceService.resetToDefaultWorkspace()
          setWorkspacePath(defaultPath)
          setIsCustom(false)
          toast({ title: '已重置为默认工作目录' })
          return
        }

        // 设置新的工作目录
        await workspaceService.setWorkspacePath(selected)
        setWorkspacePath(selected)
        setIsCustom(true)
        toast({ title: '工作目录已更改', description: `新的工作目录: ${selected}` })
      }
    } catch (error) {
      console.error('Failed to select folder:', error)
      toast({
        title: '选择文件夹失败',
        description: error instanceof Error ? error.message : '未知错误',
        variant: 'destructive',
      })
    }
  }

  const handleResetToDefault = async () => {
    try {
      await workspaceService.resetToDefaultWorkspace()
      setWorkspacePath(defaultPath)
      setIsCustom(false)
      setShowResetDialog(false)
      toast({ title: '已重置为默认工作目录' })
    } catch (error) {
      toast({
        title: '重置失败',
        description: error instanceof Error ? error.message : '未知错误',
        variant: 'destructive',
      })
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium">工作目录位置</label>
          {isCustom && (
            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">自定义</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <code className="flex-1 bg-muted px-3 py-2 rounded text-sm break-all">
            {workspacePath || '加载中...'}
          </code>
          <Button variant="outline" size="icon" onClick={handleCopyPath} title="复制路径">
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </Button>
          <Button variant="outline" size="icon" onClick={handleOpenFolder} title="打开文件夹">
            <FolderOpen className="w-4 h-4" />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          所有媒体文件（图片、视频、音频）都存储在此目录下
        </p>
      </div>

      {/* 更改工作目录按钮 */}
      <div className="flex gap-2">
        <Button variant="outline" className="flex-1" onClick={handleSelectFolder}>
          <FolderInput className="w-4 h-4 mr-2" />
          更改工作目录
        </Button>
        {isCustom && (
          <Button variant="outline" onClick={() => setShowResetDialog(true)}>
            <RotateCcw className="w-4 h-4 mr-2" />
            重置
          </Button>
        )}
      </div>

      {/* 存储统计 */}
      <div className="space-y-2">
        <label className="text-sm font-medium">存储统计</label>
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-muted p-3 rounded-lg text-center">
            <div className="text-2xl font-bold">-</div>
            <div className="text-xs text-muted-foreground">项目</div>
          </div>
          <div className="bg-muted p-3 rounded-lg text-center">
            <div className="text-2xl font-bold">-</div>
            <div className="text-xs text-muted-foreground">文件</div>
          </div>
          <div className="bg-muted p-3 rounded-lg text-center">
            <div className="text-2xl font-bold">-</div>
            <div className="text-xs text-muted-foreground">占用空间</div>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">统计功能开发中...</p>
      </div>

      {/* 重置确认对话框 */}
      <Dialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
              确认重置工作目录
            </DialogTitle>
            <DialogDescription>
              这将把工作目录重置为默认位置。现有的文件不会自动迁移，您需要手动移动文件或重新设置工作目录。
              <br />
              <br />
              <strong>默认位置:</strong> {defaultPath}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowResetDialog(false)}>
              取消
            </Button>
            <Button onClick={handleResetToDefault}>确认重置</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
