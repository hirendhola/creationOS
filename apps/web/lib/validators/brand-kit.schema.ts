import { z } from 'zod'

// ─── Brand Kit Schemas ────────────────────────────────────────────────────────

export const brandKitSchema = z.object({
  primaryColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Enter a valid hex color (e.g. #4F46E5)'),
  secondaryColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Enter a valid hex color')
    .optional(),
  fontFamily: z.string().min(1, 'Enter a font family name').max(60).optional(),
  logoUrl: z.string().url().optional().or(z.literal('')),
})
export type BrandKitInput = z.infer<typeof brandKitSchema>
