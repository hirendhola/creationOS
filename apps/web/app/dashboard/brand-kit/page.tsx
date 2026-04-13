'use client'

import { useWorkspaceStore } from '@/stores/workspace.store'
import { useBrandKit, useUpsertBrandKit } from '@/hooks/api/use-brand-kit'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { brandKitSchema, type BrandKitInput } from '@/lib/validators/brand-kit.schema'
import { useEffect, useRef, useState } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import { Label } from '@workspace/ui/components/label'
import { Card, CardContent } from '@workspace/ui/components/card'
import { Skeleton } from '@workspace/ui/components/skeleton'
import { toast } from 'sonner'
import { useS3Upload } from '@/hooks/api/use-s3-upload'
import { HugeiconsIcon } from '@hugeicons/react'
import { Upload04Icon } from '@hugeicons/core-free-icons'

export default function BrandKitPage() {
  const { activeWorkspaceId } = useWorkspaceStore()
  const { data: brandKit, isLoading } = useBrandKit(activeWorkspaceId ?? '')
  const upsert = useUpsertBrandKit()
  const { uploadFile, isUploading, progress } = useS3Upload()
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const form = useForm<BrandKitInput>({
    resolver: zodResolver(brandKitSchema),
    defaultValues: { primaryColor: '#4f46e5', secondaryColor: '', fontFamily: '' },
  })

  // Populate form when data loads
  useEffect(() => {
    if (brandKit) {
      form.reset({
        primaryColor: brandKit.primaryColor,
        secondaryColor: brandKit.secondaryColor ?? '',
        fontFamily: brandKit.fontFamily ?? '',
      })
      if (brandKit.logoUrl) setLogoUrl(brandKit.logoUrl)
    }
  }, [brandKit, form])

  const handleLogoUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file.')
      return
    }
    try {
      const url = await uploadFile(file, 'logos')
      setLogoUrl(url)
      toast.success('Logo uploaded!')
    } catch {
      toast.error('Logo upload failed.')
    }
  }

  const onSubmit = async (data: BrandKitInput) => {
    try {
      await upsert.mutateAsync({ ...data, logoUrl: logoUrl ?? '' })
      toast.success('Brand kit saved!')
    } catch {
      toast.error('Failed to save brand kit.')
    }
  }

  const primary = form.watch('primaryColor')

  return (
    <div className="max-w-2xl mx-auto pb-16">
      <PageHeader
        title="Brand Kit"
        description="Set your brand colours and typography. These are applied to all generated videos."
      />

      {isLoading ? (
        <Card className="rounded-2xl border-border/60">
          <CardContent className="p-6 flex flex-col gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex flex-col gap-2">
                <Skeleton className="h-3 w-24 rounded" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
            ))}
          </CardContent>
        </Card>
      ) : (
        <Card className="rounded-2xl border-border/60">
          <CardContent className="p-6">
            {/* Logo Uploader */}
            <div className="flex flex-col gap-2 mb-4">
              <Label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Brand Logo <span className="text-muted-foreground/50">(optional)</span>
              </Label>
              <div
                className="h-28 rounded-2xl border-2 border-dashed border-border/60 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-indigo-500/50 hover:bg-indigo-500/5 transition-colors relative overflow-hidden"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  const file = e.dataTransfer.files[0]
                  if (file) handleLogoUpload(file)
                }}
              >
                {logoUrl ? (
                  <img src={logoUrl} alt="Brand logo" className="max-h-20 max-w-full object-contain" />
                ) : isUploading ? (
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-32 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500 transition-all" style={{ width: `${progress}%` }} />
                    </div>
                    <span className="text-xs text-muted-foreground">Uploading {progress}%…</span>
                  </div>
                ) : (
                  <>
                    <HugeiconsIcon icon={Upload04Icon} className="size-6 text-muted-foreground/50" strokeWidth={1.5} />
                    <span className="text-xs text-muted-foreground">Drop your logo or click to browse</span>
                  </>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) handleLogoUpload(file)
                  }}
                />
              </div>
            </div>

            {/* Live preview strip */}
            <div
              className="h-14 rounded-xl mb-6 flex items-center justify-center transition-colors"
              style={{ backgroundColor: primary || '#4f46e5' }}
            >
              <span className="text-white text-sm font-semibold">
                {form.watch('fontFamily') || 'Preview'}
              </span>
            </div>

            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5">
              {/* Primary Color */}
              <div className="flex flex-col gap-2">
                <Label htmlFor="primary-color" className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                  Primary Color
                </Label>
                <div className="flex gap-3">
                  <input
                    type="color"
                    className="h-11 w-14 rounded-xl border border-border cursor-pointer bg-transparent"
                    value={primary}
                    onChange={(e) => form.setValue('primaryColor', e.target.value)}
                  />
                  <Input
                    id="primary-color"
                    placeholder="#4f46e5"
                    className="h-11 rounded-xl font-mono flex-1"
                    {...form.register('primaryColor')}
                  />
                </div>
                {form.formState.errors.primaryColor && (
                  <p className="text-xs text-red-500">{form.formState.errors.primaryColor.message}</p>
                )}
              </div>

              {/* Secondary Color */}
              <div className="flex flex-col gap-2">
                <Label htmlFor="secondary-color" className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                  Secondary Color <span className="text-muted-foreground/50">(optional)</span>
                </Label>
                <Input
                  id="secondary-color"
                  placeholder="#10b981"
                  className="h-11 rounded-xl font-mono"
                  {...form.register('secondaryColor')}
                />
              </div>

              {/* Font Family */}
              <div className="flex flex-col gap-2">
                <Label htmlFor="font-family" className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                  Font Family <span className="text-muted-foreground/50">(optional)</span>
                </Label>
                <Input
                  id="font-family"
                  placeholder="Inter"
                  className="h-11 rounded-xl"
                  {...form.register('fontFamily')}
                />
              </div>

              <Button
                type="submit"
                disabled={form.formState.isSubmitting}
                className="rounded-xl mt-2"
              >
                {form.formState.isSubmitting ? 'Saving…' : 'Save Brand Kit'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
