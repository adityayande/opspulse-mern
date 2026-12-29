import { z } from 'zod';
import { RUNBOOK_CATEGORIES } from '../models/Runbook.js';

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

const stepSchema = z.object({
  label: z.string().trim().min(2, 'Step label is required').max(240),
  command: z.string().trim().max(400).optional().default(''),
});

export const createRunbookSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
  category: z.enum(RUNBOOK_CATEGORIES).default('availability'),
  service: z
    .string()
    .regex(objectIdRegex, 'Invalid service ID')
    .nullable()
    .optional()
    .or(z.literal('').transform(() => null)),
  summary: z.string().trim().min(6, 'Summary must be at least 6 characters').max(400),
  tags: z.array(z.string().trim().min(1).max(30)).max(10).optional().default([]),
  steps: z.array(stepSchema).max(30).optional().default([]),
  estimatedMinutes: z.coerce.number().int().min(1).max(480).optional().default(15),
  owner: z.string().trim().max(60).optional().default('Platform SRE'),
});

export const updateRunbookSchema = z
  .object({
    title: z.string().trim().min(3).max(120).optional(),
    category: z.enum(RUNBOOK_CATEGORIES).optional(),
    service: z
      .string()
      .regex(objectIdRegex, 'Invalid service ID')
      .nullable()
      .optional()
      .or(z.literal('').transform(() => null)),
    summary: z.string().trim().min(6).max(400).optional(),
    tags: z.array(z.string().trim().min(1).max(30)).max(10).optional(),
    steps: z.array(stepSchema).max(30).optional(),
    estimatedMinutes: z.coerce.number().int().min(1).max(480).optional(),
    owner: z.string().trim().max(60).optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'Provide at least one field to update',
  });
