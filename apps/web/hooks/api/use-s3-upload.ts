import { useState } from 'react'
import axios from 'axios'
import { apiClient } from '@/lib/api-client'
import { BYPASS_AUTH } from '@/lib/dev-config'

interface PresignedResponse {
  uploadUrl: string
  publicUrl: string
  key: string
}

export function useS3Upload() {
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)

  const uploadFile = async (
    file: File, 
    folder: 'logos' | 'avatars' | 'voices' = 'avatars'
  ): Promise<string> => {
    setIsUploading(true)
    setProgress(0)

    try {
      // 1. In dev-bypass mode, we just return an ObjectURL so the UI works locally
      if (BYPASS_AUTH) {
        return new Promise((resolve) => {
          let p = 0
          const interval = setInterval(() => {
            p += 20
            setProgress(p)
            if (p >= 100) {
              clearInterval(interval)
              resolve(URL.createObjectURL(file))
            }
          }, 200)
        })
      }

      // 2. Request a presigned URL from the backend
      const { data } = await apiClient.post<PresignedResponse>('/upload/presigned-url', {
        filename: file.name,
        contentType: file.type,
        folder,
      })

      // 3. Upload directly to S3
      await axios.put(data.uploadUrl, file, {
        headers: {
          'Content-Type': file.type,
        },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total)
            setProgress(pct)
          }
        },
      })

      // 4. Return the public URL to be stored in the DB (BrandKit, Actor, etc.)
      return data.publicUrl
      
    } finally {
      setIsUploading(false)
      setProgress(0)
    }
  }

  return { uploadFile, isUploading, progress }
}
