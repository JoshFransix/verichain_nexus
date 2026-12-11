import { z } from 'zod';

export const listAgentsQuerySchema = z.object({
  q: z.string().trim().min(1).max(100).optional(),
  status: z.enum(['active', 'inactive', 'all']).default('active'),
  owner: z
    .string()
    .regex(/^0x[0-9a-fA-F]{40}$/, 'must be an address')
    .transform((value) => value.toLowerCase())
    .optional(),
  capability: z.string().trim().min(1).max(64).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z
    .string()
    .regex(/^\d+$/, 'must be a cursor returned by a previous page')
    .transform(Number)
    .optional(),
});

export type ListAgentsQuery = z.infer<typeof listAgentsQuerySchema>;
