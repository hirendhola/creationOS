'use client'

import { useWorkspaceStore } from '@/stores/workspace.store'
import { useWorkspaceMembers, useInviteMember, useRemoveMember, useUpdateMemberRole } from '@/hooks/api/use-workspaces'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { inviteMemberSchema, type InviteMemberInput } from '@/lib/validators/workspace.schema'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import { Card, CardContent } from '@workspace/ui/components/card'
import { Avatar, AvatarFallback } from '@workspace/ui/components/avatar'
import { Skeleton } from '@workspace/ui/components/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@workspace/ui/components/select'
import { HugeiconsIcon } from '@hugeicons/react'
import { Delete01Icon } from '@hugeicons/core-free-icons'
import { toast } from 'sonner'

export default function MembersSettingsPage() {
  const { activeWorkspaceId } = useWorkspaceStore()
  const wsId = activeWorkspaceId ?? ''
  const { data: members, isLoading } = useWorkspaceMembers(wsId)
  const inviteMember = useInviteMember(wsId)
  const removeMember = useRemoveMember(wsId)
  const updateRole = useUpdateMemberRole(wsId)
  const [removeId, setRemoveId] = useState<string | null>(null)

  const form = useForm<InviteMemberInput>({
    resolver: zodResolver(inviteMemberSchema),
    defaultValues: { email: '', role: 'EDITOR' },
  })

  const onInvite = async (data: InviteMemberInput) => {
    try {
      await inviteMember.mutateAsync(data)
      toast.success(`Invite sent to ${data.email}`)
      form.reset()
    } catch {
      toast.error('Failed to send invite.')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Invite */}
      <Card className="rounded-2xl border-border/60">
        <CardContent className="p-6">
          <h2 className="text-sm font-semibold mb-4 uppercase tracking-widest text-muted-foreground">
            Invite Member
          </h2>
          <form onSubmit={form.handleSubmit(onInvite)} className="flex gap-3">
            <Input
              placeholder="colleague@company.com"
              type="email"
              className="h-10 rounded-xl flex-1"
              {...form.register('email')}
            />
            <Select
              defaultValue="EDITOR"
              onValueChange={(v) => form.setValue('role', v as InviteMemberInput['role'])}
            >
              <SelectTrigger className="h-10 rounded-xl w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ADMIN">Admin</SelectItem>
                <SelectItem value="EDITOR">Editor</SelectItem>
                <SelectItem value="VIEWER">Viewer</SelectItem>
              </SelectContent>
            </Select>
            <Button type="submit" disabled={form.formState.isSubmitting} className="h-10 rounded-xl">
              {form.formState.isSubmitting ? 'Sending…' : 'Invite'}
            </Button>
          </form>
          {form.formState.errors.email && (
            <p className="text-xs text-red-500 mt-2">{form.formState.errors.email.message}</p>
          )}
        </CardContent>
      </Card>

      {/* Members */}
      <Card className="rounded-2xl border-border/60">
        <CardContent className="p-6">
          <h2 className="text-sm font-semibold mb-4 uppercase tracking-widest text-muted-foreground">
            Members
          </h2>
          {isLoading ? (
            <div className="flex flex-col gap-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="size-9 rounded-xl" />
                  <div className="flex-1 flex flex-col gap-1.5">
                    <Skeleton className="h-3.5 w-32 rounded" />
                    <Skeleton className="h-3 w-48 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-border/40">
              {(members ?? []).map((m) => (
                <div key={m.id} className="flex items-center justify-between py-3 gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar className="size-9 rounded-xl shrink-0">
                      <AvatarFallback className="rounded-xl text-xs font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300">
                        {m.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{m.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{m.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Select
                      defaultValue={m.role}
                      onValueChange={(v) =>
                        updateRole.mutate({ memberId: m.id, role: v as InviteMemberInput['role'] })
                      }
                    >
                      <SelectTrigger className="h-8 rounded-lg text-xs w-24">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ADMIN">Admin</SelectItem>
                        <SelectItem value="EDITOR">Editor</SelectItem>
                        <SelectItem value="VIEWER">Viewer</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="size-8 p-0 rounded-lg text-muted-foreground hover:text-red-500"
                      onClick={() => setRemoveId(m.id)}
                      aria-label="Remove member"
                    >
                      <HugeiconsIcon icon={Delete01Icon} className="size-4" strokeWidth={1.5} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={!!removeId}
        onOpenChange={(open) => !open && setRemoveId(null)}
        title="Remove member?"
        description="This person will lose access to your workspace immediately."
        confirmLabel="Remove"
        onConfirm={async () => {
          if (!removeId) return
          await removeMember.mutateAsync(removeId)
          toast.success('Member removed')
          setRemoveId(null)
        }}
        isPending={removeMember.isPending}
      />
    </div>
  )
}
