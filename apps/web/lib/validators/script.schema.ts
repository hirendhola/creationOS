import { z } from 'zod'

// ─── Script Schemas ───────────────────────────────────────────────────────────

export const editScriptSchema = z.object({
  content: z
    .string()
    .min(10, 'Script content must be at least 10 characters')
    .max(5000, 'Script content is too long'),
})
export type EditScriptInput = z.infer<typeof editScriptSchema>
