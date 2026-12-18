import { z } from 'zod';
const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Expected a valid ID');
export const createIncidentSchema = z.object({
  body: z.object({
    title: z.string().trim().min(4).max(160),
    description: z.string().trim().min(8).max(5000),
    severity: z.enum(['SEV-1', 'SEV-2', 'SEV-3', 'SEV-4']),
    service: z.string().trim().min(2).max(100),
    commander: objectId.optional(),
    detectedAt: z.coerce.date().optional(),
  }),
});
export const updateIncidentSchema = z.object({
  params: z.object({ id: objectId }),
  body: z
    .object({
      title: z.string().trim().min(4).max(160).optional(),
      description: z.string().trim().min(8).max(5000).optional(),
      severity: z.enum(['SEV-1', 'SEV-2', 'SEV-3', 'SEV-4']).optional(),
      service: z.string().trim().min(2).max(100).optional(),
      commander: objectId.nullable().optional(),
    })
    .strict(),
});
export const transitionSchema = z.object({
  params: z.object({ id: objectId }),
  body: z.object({
    status: z.enum(['OPEN', 'INVESTIGATING', 'IDENTIFIED', 'MITIGATED', 'RESOLVED', 'CLOSED']),
    note: z.string().trim().max(2000).optional().default(''),
  }),
});
export const rootCauseSchema = z.object({
  params: z.object({ id: objectId }),
  body: z
    .object({
      summary: z.string().trim().max(2000).optional(),
      category: z.string().trim().max(100).optional(),
      contributingFactors: z.array(z.string().trim().min(1).max(300)).max(20).optional(),
      impact: z.string().trim().max(2000).optional(),
      resolutionNote: z.string().trim().max(2000).optional(),
      lessonsLearned: z.string().trim().max(2000).optional(),
    })
    .refine((v) => Object.keys(v).length > 0, 'At least one field is required'),
});
export const timelineNoteSchema = z.object({
  params: z.object({ id: objectId }),
  body: z.object({ message: z.string().trim().min(2).max(2000) }),
});
export const createActionSchema = z.object({
  params: z.object({ id: objectId }),
  body: z.object({
    title: z.string().trim().min(3).max(160),
    description: z.string().trim().max(1500).optional().default(''),
    owner: objectId.optional(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional().default('MEDIUM'),
    dueDate: z.coerce.date().optional(),
  }),
});
export const updateActionSchema = z.object({
  params: z.object({ actionItemId: objectId }),
  body: z
    .object({
      title: z.string().trim().min(3).max(160).optional(),
      description: z.string().trim().max(1500).optional(),
      owner: objectId.optional(),
      priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
      status: z.enum(['TODO', 'IN_PROGRESS', 'DONE']).optional(),
      dueDate: z.coerce.date().nullable().optional(),
    })
    .strict(),
});
export const listQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    search: z.string().max(100).optional(),
    status: z
      .enum(['OPEN', 'INVESTIGATING', 'IDENTIFIED', 'MITIGATED', 'RESOLVED', 'CLOSED'])
      .optional(),
    severity: z.enum(['SEV-1', 'SEV-2', 'SEV-3', 'SEV-4']).optional(),
    service: z.string().max(100).optional(),
  }),
});
