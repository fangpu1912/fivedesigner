import { convertFileSrc } from '@tauri-apps/api/core'
import { appDataDir, join } from '@tauri-apps/api/path'
import { exists, mkdir, readDir, readFile, remove, writeFile } from '@tauri-apps/plugin-fs'
import { Store } from '@tauri-apps/plugin-store'

export type AssetType = 'storyboard' | 'character' | 'scene' | 'prop' | 'video' | 'audio'

export interface FileMetadata {
  id: string
  name: string
  originalName: string
  path: string
  relativePath: string
  type: AssetType
  mimeType: string
  size: number
  createdAt: number
  updatedAt: number
  projectName?: string
  episodeName?: string
  metadata?: Record<string, unknown>
}

interface DirectoryEntry {
  name: string
  isDirectory: boolean
  isFile: boolean
  isSymlink: boolean
}

const WORKSPACE_CONFIG_KEY = 'workspace_path'

function getAssetSubDirectory(type: AssetType): string {
  switch (type) {
    case 'character':
      return 'characters'
    case 'scene':
      return 'scenes'
    case 'prop':
      return 'props'
    case 'storyboard':
      return 'storyboards'
    case 'video':
      return 'videos'
    case 'audio':
      return 'audios'
    default:
      return 'storyboards'
  }
}

function sanitizeSegment(value: string | undefined, fallback: string): string {
  if (!value) {
    return fallback
  }

  // 保留中文、日文、韩文、字母、数字、空格和常见符号
  // 移除文件系统不允许的字符: \ / : * ? " < > |
  return value.replace(/[\\/:*?"<>|]/g, '_').trim() || fallback
}

export class WorkspaceService {
  private static instance: WorkspaceService
  private baseDir = ''
  private initialized = false
  private store: Store | null = null

  private constructor() {}

  static getInstance(): WorkspaceService {
    if (!WorkspaceService.instance) {
      WorkspaceService.instance = new WorkspaceService()
    }

    return WorkspaceService.instance
  }

  async initialize(): Promise<void> {
    if (this.initialized) {
      return
    }

    this.store = await Store.load('workspace-config.json')

    const customPath = await this.store.get<string>(WORKSPACE_CONFIG_KEY)
    this.baseDir = customPath || (await appDataDir())

    await this.ensureDir('projects')
    await this.ensureDir('temp')

    this.initialized = true
  }

  async setWorkspacePath(newPath: string): Promise<void> {
    if (!this.store) {
      this.store = await Store.load('workspace-config.json')
    }

    await this.store.set(WORKSPACE_CONFIG_KEY, newPath)
    await this.store.save()

    this.baseDir = newPath
    this.initialized = false
    await this.initialize()
  }

  async resetToDefaultWorkspace(): Promise<void> {
    if (!this.store) {
      this.store = await Store.load('workspace-config.json')
    }

    await this.store.delete(WORKSPACE_CONFIG_KEY)
    await this.store.save()

    this.baseDir = await appDataDir()
    this.initialized = false
    await this.initialize()
  }

  async isCustomWorkspace(): Promise<boolean> {
    if (!this.store) {
      this.store = await Store.load('workspace-config.json')
    }

    const customPath = await this.store.get<string>(WORKSPACE_CONFIG_KEY)
    return !!customPath
  }

  private async ensureDir(relativePath: string): Promise<string> {
    const fullPath = await join(this.baseDir, relativePath)
    if (!(await exists(fullPath))) {
      await mkdir(fullPath, { recursive: true })
    }

    return fullPath
  }

  private generateFilePath(
    type: AssetType,
    originalName: string,
    projectId?: string,
    episodeId?: string,
    projectName?: string,
    episodeName?: string
  ): { relativePath: string; id: string } {
    const timestamp = Date.now()

    const toSegment = (id: string | undefined, name: string | undefined, fallback: string): string => {
      if (id && name) {
        const shortId = id.length > 8 ? id.slice(0, 8) : id
        return sanitizeSegment(name, id).substring(0, 40) + '_' + shortId
      }
      if (id) return sanitizeSegment(id, fallback)
      if (name) return sanitizeSegment(name, fallback)
      return fallback
    }

    const safeProjectId = toSegment(projectId, projectName, 'default_project')
    const safeEpisodeId = toSegment(episodeId, episodeName, 'default_episode')
    const ext = originalName.split('.').pop() || 'bin'
    const baseName = originalName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9.-]/g, '_')
    const typeDir = getAssetSubDirectory(type)

    return {
      relativePath: `projects/${safeProjectId}/${safeEpisodeId}/${typeDir}/${timestamp}_${baseName}.${ext}`,
      id: `${type}_${timestamp}_${Math.random().toString(36).slice(2, 11)}`,
    }
  }

  async saveFile(
    data: Uint8Array,
    type: AssetType,
    originalName: string,
    options?: {
      projectId?: string
      episodeId?: string
      projectName?: string
      episodeName?: string
      mimeType?: string
      metadata?: Record<string, unknown>
      saveMetadata?: boolean
    }
  ): Promise<FileMetadata> {
    await this.initialize()

    const {
      projectId,
      episodeId,
      projectName,
      episodeName,
      mimeType,
      metadata,
      saveMetadata: shouldSaveMetadata = true,
    } = options || {}
    // 优先使用 ID 作为路径，避免中文编码问题
    const pathProject = projectId || sanitizeSegment(projectName, 'default_project')
    const pathEpisode = episodeId || sanitizeSegment(episodeName, 'default_episode')
    const pathInfo = this.generateFilePath(type, originalName, pathProject, pathEpisode, projectName, episodeName)
    const fullPath = await join(this.baseDir, pathInfo.relativePath)

    const lastSlash = fullPath.lastIndexOf('/')
    const lastBackslash = fullPath.lastIndexOf('\\')
    const lastSeparator = Math.max(lastSlash, lastBackslash)
    const dirPath = lastSeparator > 0 ? fullPath.slice(0, lastSeparator) : fullPath
    const relativeDir = dirPath.replace(this.baseDir, '').replace(/^[\\/]/, '')

    await this.ensureDir(relativeDir)
    await writeFile(fullPath, data)

    const fileMetadata: FileMetadata = {
      id: pathInfo.id,
      name: pathInfo.relativePath.split('/').pop() || originalName,
      originalName,
      path: fullPath,
      relativePath: pathInfo.relativePath,
      type,
      mimeType: mimeType || this.getMimeType(originalName),
      size: data.length,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      projectName,
      episodeName,
      metadata,
    }

    if (shouldSaveMetadata) {
      await this.saveMetadata(fileMetadata)
    }
    return fileMetadata
  }

  async getAssetUrl(relativePath: string): Promise<string> {
    await this.initialize()
    const fullPath = await join(this.baseDir, relativePath)
    return convertFileSrc(fullPath)
  }

  async deleteFile(relativePath: string): Promise<void> {
    await this.initialize()

    const fullPath = await join(this.baseDir, relativePath)
    if (await exists(fullPath)) {
      await remove(fullPath)
    }

    const metaPath = `${fullPath}.meta.json`
    if (await exists(metaPath)) {
      await remove(metaPath)
    }
  }

  async getMetadata(relativePath: string): Promise<FileMetadata | null> {
    await this.initialize()

    const metaPath = await join(this.baseDir, `${relativePath}.meta.json`)
    if (!(await exists(metaPath))) {
      return null
    }

    try {
      const data = await readFile(metaPath)
      return JSON.parse(new TextDecoder().decode(data)) as FileMetadata
    } catch {
      return null
    }
  }

  private async saveMetadata(metadata: FileMetadata): Promise<void> {
    const metaPath = `${metadata.path}.meta.json`
    const data = new TextEncoder().encode(JSON.stringify(metadata, null, 2))
    await writeFile(metaPath, data)
  }

  private getMimeType(filename: string): string {
    const ext = filename.split('.').pop()?.toLowerCase()
    const mimeTypes: Record<string, string> = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      webp: 'image/webp',
      mp4: 'video/mp4',
      webm: 'video/webm',
      mp3: 'audio/mpeg',
      wav: 'audio/wav',
      ogg: 'audio/ogg',
      json: 'application/json',
    }

    return mimeTypes[ext || ''] || 'application/octet-stream'
  }

  async getWorkspacePath(subPath?: string): Promise<string> {
    await this.initialize()

    if (subPath) {
      return join(this.baseDir, subPath)
    }

    return this.baseDir
  }

  async listDirectory(
    type: AssetType,
    projectId: string,
    episodeId?: string
  ): Promise<FileMetadata[]> {
    await this.initialize()

    const safeProjectId = sanitizeSegment(projectId, 'global')
    const safeEpisodeId = sanitizeSegment(episodeId, 'default')
    const typeDir = getAssetSubDirectory(type)
    const fullDir = await join(this.baseDir, 'projects', safeProjectId, safeEpisodeId, typeDir)

    if (!(await exists(fullDir))) {
      return []
    }

    const metadataPaths = await this.collectMetadataFiles(fullDir)
    const items = await Promise.all(
      metadataPaths.map(async metaPath => {
        try {
          const data = await readFile(metaPath)
          return JSON.parse(new TextDecoder().decode(data)) as FileMetadata
        } catch {
          return null
        }
      })
    )

    return items
      .filter((item): item is FileMetadata => item !== null)
      .sort((a, b) => b.updatedAt - a.updatedAt)
  }

  private async collectMetadataFiles(directory: string): Promise<string[]> {
    const entries = (await readDir(directory)) as DirectoryEntry[]
    const metadataFiles: string[] = []

    for (const entry of entries) {
      const entryPath = await join(directory, entry.name)

      if (entry.isDirectory) {
        metadataFiles.push(...(await this.collectMetadataFiles(entryPath)))
        continue
      }

      if (entry.isFile && entry.name.endsWith('.meta.json')) {
        metadataFiles.push(entryPath)
      }
    }

    return metadataFiles
  }
}

export const workspaceService = WorkspaceService.getInstance()
