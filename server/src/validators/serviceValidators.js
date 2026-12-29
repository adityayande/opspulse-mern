import { z } from 'zod';
import { SERVICE_ENVIRONMENTS, SERVICE_STATUSES } from '../models/Service.js';

const optionalUrlField = z
  .string()
  .trim()
  .max(300)
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Repository URL must start with http:// or https://' }
  );

export const createServiceSchema = z.object({
  name: z.string().trim().min(2, 'Service name must be at least 2 characters').max(80),
  environment: z.enum(SERVICE_ENVIRONMENTS).default('production'),
  status: z.enum(SERVICE_STATUSES).default('operational'),
  owner: z.string().trim().min(2, 'Owner team is required').max(60),
  version: z.string().trim().max(32).optional().default('v1.0.0'),
  repoUrl: optionalUrlField.optional().default(''),
  description: z.string().trim().max(500).optional().default(''),
});

export const updateServiceSchema = z
  .object({
    name: z.string().trim().min(2, 'Service name must be at least 2 characters').max(80).optional(),
    environment: z.enum(SERVICE_ENVIRONMENTS).optional(),
    status: z.enum(SERVICE_STATUSES).optional(),
    owner: z.string().trim().min(2, 'Owner team is required').max(60).optional(),
    version: z.string().trim().max(32).optional(),
    repoUrl: optionalUrlField.optional(),
    description: z.string().trim().max(500).optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'Provide at least one field to update',
  });
