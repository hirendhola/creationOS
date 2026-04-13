'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useResetPassword } from '@/hooks/api/use-auth'
import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import { HugeiconsIcon } from '@hugeicons/react'
import { LockPasswordIcon } from '@hugeicons/core-free-icons'
import { toast } from 'sonner'
import { Suspense } from 'react'

const resetPasswordSchema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

type ResetPasswordInput = z.infer<typeof resetPasswordSchema>

function ResetPasswordForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')
  const resetPassword = useResetPassword()

  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '' },
  })

  // If no token in URL
  if (!token) {
    return (
      <div className="text-center space-y-4">
        <p className="text-sm text-destructive">Invalid or missing reset token.</p>
        <Button variant="outline" onClick={() => router.push('/forgot-password')} className="w-full">
          Request new reset link
        </Button>
      </div>
    )
  }

  const onSubmit = async (data: ResetPasswordInput) => {
    try {
      await resetPassword.mutateAsync({ token, password: data.password })
      toast.success('Password reset successfully')
      router.push('/login')
    } catch {
      toast.error('Failed to reset password. The link might be expired.')
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <div className="space-y-2">
        <label htmlFor="password" className="text-sm font-medium leading-none">
          New Password
        </label>
        <div className="relative">
          <HugeiconsIcon
            icon={LockPasswordIcon}
            className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
          />
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            className="pl-9 bg-background/50"
            {...form.register('password')}
            disabled={resetPassword.isPending}
          />
        </div>
        {form.formState.errors.password && (
          <p className="text-sm text-destructive">{form.formState.errors.password.message}</p>
        )}
      </div>

      <Button type="submit" disabled={resetPassword.isPending} className="w-full">
        {resetPassword.isPending ? 'Resetting...' : 'Reset password'}
      </Button>
    </form>
  )
}

export default function ResetPasswordPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Set new password</h1>
        <p className="text-sm text-balance text-muted-foreground">
          Enter your new password below.
        </p>
      </div>

      <Suspense fallback={<div className="h-40 flex items-center justify-center text-sm text-muted-foreground">Loading...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  )
}
