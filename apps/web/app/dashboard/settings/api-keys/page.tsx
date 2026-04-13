'use client'

import { useState } from 'react'
import { useApiKeys, useCreateApiKey, useDeleteApiKey } from '@/hooks/api/use-auth'
import { CopyButton } from '@/components/shared/copy-button'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import { Card, CardContent } from '@workspace/ui/components/card'
import { Skeleton } from '@workspace/ui/components/skeleton'
import { HugeiconsIcon } from '@hugeicons/react'
import { PlusSignIcon, Delete01Icon } from '@hugeicons/core-free-icons'
import { toast } from 'sonner'

export default function ApiKeysSettingsPage() {
  const { data: keys, isLoading } = useApiKeys()
  const createKey = useCreateApiKey()
  const deleteKey = useDeleteApiKey()
  const [name, setName] = useState('')
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const handleCreate = async () => {
    if (!name.trim()) return
    try {
      await createKey.mutateAsync(name.trim())
      toast.success('API key created')
      setName('')
    } catch {
      toast.error('Failed to create API key.')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Create Key */}
      <Card className="rounded-2xl border-border/60">
        <CardContent className="p-6">
          <h2 className="text-sm font-semibold mb-4 uppercase tracking-widest text-muted-foreground">
            Create API Key
          </h2>
          <div className="flex gap-3">
            <Input
              placeholder="Key name (e.g. Production)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              className="h-10 rounded-xl flex-1"
            />
            <Button
              onClick={handleCreate}
              disabled={createKey.isPending || !name.trim()}
              className="rounded-xl gap-2 h-10"
            >
              <HugeiconsIcon icon={PlusSignIcon} className="size-4" strokeWidth={2} />
              Create
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Keys List */}
      <Card className="rounded-2xl border-border/60">
        <CardContent className="p-6">
          <h2 className="text-sm font-semibold mb-4 uppercase tracking-widest text-muted-foreground">
            Active Keys
          </h2>
          {isLoading ? (
            <div className="flex flex-col gap-2">
              {[1, 2].map((i) => <Skeleton key={i} className="h-12 w-full rounded-xl" />)}
            </div>
          ) : !keys || keys.length === 0 ? (
            <p className="text-sm text-muted-foreground">No API keys yet.</p>
          ) : (
            <div className="flex flex-col divide-y divide-border/40">
              {keys.map((k) => (
                <div key={k.id} className="flex items-center justify-between py-3 gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{k.name}</p>
                    <p className="text-xs font-mono text-muted-foreground truncate mt-0.5">
                      {k.key.slice(0, 12)}••••••••••••
                    </p>
                    {k.lastUsedAt && (
                      <p className="text-[10px] text-muted-foreground/60">
                        Last used {new Date(k.lastUsedAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <CopyButton text={k.key} />
                    <Button
                      size="sm"
                      variant="ghost"
                      className="size-8 p-0 rounded-lg text-muted-foreground hover:text-red-500"
                      onClick={() => setDeleteId(k.id)}
                      aria-label="Delete key"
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
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Revoke API key?"
        description="Any integrations using this key will stop working immediately. This cannot be undone."
        confirmLabel="Revoke Key"
        onConfirm={async () => {
          if (!deleteId) return
          await deleteKey.mutateAsync(deleteId)
          toast.success('API key revoked')
          setDeleteId(null)
        }}
        isPending={deleteKey.isPending}
      />
    </div>
  )
}
