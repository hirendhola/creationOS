'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { registerSchema, type RegisterInput } from '@/lib/validators/auth.schema'
import { useRegister } from '@/hooks/api/use-auth'
import { useAsyncAction } from '@/hooks/ui/use-async-action'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import { Label } from '@workspace/ui/components/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@workspace/ui/components/card'

export function RegisterForm() {
  const router = useRouter()
  const register = useRegister()

  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', workspaceName: '' },
  })

  const { execute, isPending } = useAsyncAction<RegisterInput>(
    async (data) => {
      await register.mutateAsync(data)
      router.push('/dashboard')
    },
    { successMessage: 'Account created! Welcome to CreationOS.' }
  )

  return (
    <Card className="rounded-2xl border-border/60 shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl font-semibold">Create account</CardTitle>
        <CardDescription>Get started — your first workspace is free.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(execute)} className="flex flex-col gap-4">
          {([
            { id: 'name', label: 'Full Name', type: 'text', placeholder: 'Jane Smith', autoComplete: 'name' },
            { id: 'email', label: 'Email', type: 'email', placeholder: 'you@company.com', autoComplete: 'email' },
            { id: 'password', label: 'Password', type: 'password', placeholder: '••••••••', autoComplete: 'new-password' },
            { id: 'workspaceName', label: 'Workspace Name', type: 'text', placeholder: 'Acme Marketing', autoComplete: 'off' },
          ] as const).map(({ id, label, type, placeholder, autoComplete }) => (
            <div key={id} className="flex flex-col gap-1.5">
              <Label htmlFor={id} className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                {label}
              </Label>
              <Input
                id={id}
                type={type}
                placeholder={placeholder}
                autoComplete={autoComplete}
                className="h-11 rounded-xl"
                {...form.register(id)}
              />
              {form.formState.errors[id] && (
                <p className="text-xs text-red-500">{form.formState.errors[id]?.message}</p>
              )}
            </div>
          ))}

          <Button
            type="submit"
            disabled={isPending}
            className="h-11 rounded-xl w-full mt-1 font-medium"
          >
            {isPending ? 'Creating account…' : 'Create account'}
          </Button>
        </form>

        <p className="text-center text-xs text-muted-foreground mt-5">
          Already have an account?{' '}
          <Link href="/login" className="text-foreground font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  )
}
