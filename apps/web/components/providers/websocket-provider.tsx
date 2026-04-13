'use client'

import { useEffect } from 'react'
import { io, Socket } from 'socket.io-client'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth.store'
import { useWorkspaceStore } from '@/stores/workspace.store'
import { BYPASS_AUTH } from '@/lib/dev-config'
import { qk } from '@/lib/query-keys'
import { toast } from 'sonner'
import type { Video } from '@/hooks/api/use-videos'
import type { BatchJob } from '@/hooks/api/use-batch'

let socket: Socket | null = null

export function WebSocketProvider({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient()
  const { token } = useAuthStore()
  const { activeWorkspaceId } = useWorkspaceStore()

  useEffect(() => {
    // Prevent connecting if bypassing auth or missing token
    if (BYPASS_AUTH || !token || !activeWorkspaceId) return

    // Derive WS URL from API URL (removing /api/v1 if present)
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || apiUrl.replace(/\/api\/v1\/?$/, '')

    socket = io(wsUrl, {
      auth: { token },
      transports: ['websocket'],
      autoConnect: true,
    })

    socket.on('connect', () => {
      console.log('[WebSocket] Connected')
    })

    // Video Rendering Progress
    socket.on('video.rendering.progress', (data: { videoId: string; progress: number; status: string }) => {
      // Optimistically update the specific video detail
      qc.setQueryData(qk.videos.detail(data.videoId), (old: Video | undefined) => {
        if (!old) return old
        return { ...old, status: data.status, renderProgress: data.progress }
      })
      
      // Optimistically update the video status query
      qc.setQueryData(qk.videos.status(data.videoId), (old: Video | undefined) => {
        if (!old) return old
        return { ...old, status: data.status, renderProgress: data.progress }
      })
      
      // Update in lists (all workspace videos)
      qc.setQueryData(qk.videos.all(activeWorkspaceId), (old: Video[] | undefined) => {
        if (!old) return old
        return old.map(v => v.id === data.videoId ? { ...v, status: data.status, renderProgress: data.progress } : v)
      })
    })

    // Video Terminal States (Completed/Failed)
    socket.on('video.completed', (data: { videoId: string }) => {
      toast.success('Video render completed!')
      qc.invalidateQueries({ queryKey: qk.videos.detail(data.videoId) })
      qc.invalidateQueries({ queryKey: qk.videos.all(activeWorkspaceId) })
    })

    socket.on('video.failed', (data: { videoId: string, reason: string }) => {
      toast.error(`Video render failed: ${data.reason}`)
      qc.invalidateQueries({ queryKey: qk.videos.detail(data.videoId) })
      qc.invalidateQueries({ queryKey: qk.videos.all(activeWorkspaceId) })
    })

    // Batch Job Progress
    socket.on('batch.job.progress', (data: { jobId: string; completedVideos: number; failedVideos: number; status: string }) => {
      qc.setQueryData(qk.batch.detail(data.jobId), (old: BatchJob | undefined) => {
        if (!old) return old
        return { ...old, status: data.status, completedVideos: data.completedVideos, failedVideos: data.failedVideos }
      })
      
      qc.setQueryData(qk.batch.all(activeWorkspaceId), (old: BatchJob[] | undefined) => {
        if (!old) return old
        return old.map(j => j.id === data.jobId ? { ...j, status: data.status, completedVideos: data.completedVideos, failedVideos: data.failedVideos } : j)
      })
    })

    socket.on('notification.new', (data: { title: string, message: string }) => {
      toast(data.title, { description: data.message })
      qc.invalidateQueries({ queryKey: qk.notifications.all() })
    })

    return () => {
      if (socket) {
        socket.disconnect()
        socket = null
      }
    }
  }, [token, activeWorkspaceId, qc])

  return <>{children}</>
}
