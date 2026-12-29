import { z } from 'zod';
import { INCIDENT_SEVERITIES, INCIDENT_STATUSES } from '../models/Incident.js';

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

export const createIncidentSchema = z.object({
  title: z.string().trim().min(4, 'Title must be at least 4 characters').max(140),
  summary: z.string().trim().min(8, 'Summary must be at least 8 characters').max(2000),
  severity: z.enum(INCIDENT_SEVERITIES).default('SEV-3'),
  status: z.enum(INCIDENT_STATUSES).optional().default('open'),
  service: z.string().regex(objectIdRegex, 'Please select a valid service'),
  runbook: z
    .string()
    .regex(objectIdRegex, 'Invalid runbook ID')
    .nullable()
    .optional()
    .or(z.literal('').transform(() => null)),
  assignee: z.string().trim().max(80).optional().default('Unassigned'),
  rootCause: z.string().trim().max(1000).optional().default(''),
  resolutionNotes: z.string().trim().max(1000).optional().default(''),
  startedAt: z.string().datetime().optional(),
});

export const updateIncidentSchema = z
  .object({
    title: z.string().trim().min(4).max(140).optional(),
    summary: z.string().trim().min(8).max(2000).optional(),
    severity: z.enum(INCIDENT_SEVERITIES).optional(),
    status: z.enum(INCIDENT_STATUSES).optional(),
    service: z.string().regex(objectIdRegex, 'Invalid service ID').optional(),
    runbook: z
      .string()
      .regex(objectIdRegex, 'Invalid runbook ID')
      .nullable()
      .optional()
      .or(z.literal('').transform(() => null)),
    assignee: z.string().trim().max(80).optional(),
    rootCause: z.string().trim().max(1000).optional(),
    resolutionNotes: z.string().trim().max(1000).optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'Provide at least one field to update',
  });

export const timelineCommentSchema = z.object({
  message: z.string().trim().min(2, 'Comment cannot be empty').max(1000),
});
