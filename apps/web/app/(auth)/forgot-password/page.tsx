'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { forgotPasswordSchema, type ForgotPasswordInput } from '@/lib/validators/auth.schema'
import { useForgotPassword } from '@/hooks/api/use-auth'
import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import { HugeiconsIcon } from '@hugeicons/react'
import { Mail01Icon, ArrowLeft01Icon } from '@hugeicons/core-free-icons'
import { toast } from 'sonner'
import { useState } from 'react'

export default function ForgotPasswordPage() {
  const router = useRouter()
  const forgotPassword = useForgotPassword()
  const [isSubmitted, setIsSubmitted] = useState(false)

  const form = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  const onSubmit = async (data: ForgotPasswordInput) => {
    try {
      await forgotPassword.mutateAsync(data)
      setIsSubmitted(true)
      toast.success('Check your email for a reset link')
    } catch {
      toast.error('Failed to send reset email')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Reset password</h1>
        <p className="text-sm text-balance text-muted-foreground">
          {isSubmitted
            ? "We've sent a password reset link to your email."
            : 'Enter your email and we will send you a reset link.'}
        </p>
      </div>

      {!isSubmitted ? (
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium leading-none">
              Email
            </label>
            <div className="relative">
              <HugeiconsIcon
                icon={Mail01Icon}
                className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
              />
              <Input
                id="email"
                type="email"
                placeholder="m@example.com"
                className="pl-9 bg-background/50"
                {...form.register('email')}
                disabled={forgotPassword.isPending}
              />
            </div>
            {form.formState.errors.email && (
              <p className="text-sm text-destructive">{form.formState.errors.email.message}</p>
            )}
          </div>

          <Button type="submit" disabled={forgotPassword.isPending} className="w-full">
            {forgotPassword.isPending ? 'Sending...' : 'Send reset link'}
          </Button>
        </form>
      ) : (
        <Button variant="outline" className="w-full" onClick={() => router.push('/login')}>
          Return to login
        </Button>
      )}

      <div className="text-center text-sm">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors underline underline-offset-4"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} className="size-3.5" />
          Back to login
        </Link>
      </div>
    </div>
  )
}
