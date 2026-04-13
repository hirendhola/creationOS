import { z } from 'zod'

// ─── Campaign Schemas ─────────────────────────────────────────────────────────

export const createCampaignSchema = z.object({
  name: z
    .string()
    .min(3, 'Campaign name must be at least 3 characters')
    .max(80, 'Campaign name is too long'),
  goal: z
    .string()
    .min(10, 'Describe the marketing goal in at least 10 characters')
    .max(500, 'Goal description is too long'),
  targetAudience: z
    .string()
    .max(300, 'Target audience description is too long')
    .optional(),
})
export type CreateCampaignInput = z.infer<typeof createCampaignSchema>

export const updateCampaignSchema = createCampaignSchema.partial()
export type UpdateCampaignInput = z.infer<typeof updateCampaignSchema>

export const generateScriptSchema = z.object({
  brief: z
    .string()
    .min(10, 'Provide a detailed script brief (min 10 characters)')
    .max(1000, 'Brief is too long — keep it under 1000 characters'),
  angle: z.string().max(200).optional(),
})
export type GenerateScriptInput = z.infer<typeof generateScriptSchema>
