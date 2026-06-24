const { z } = require('zod');

const EventSchema = z.object({
  id: z.string(),
  timestamp: z.string(),
  type: z.string(),
  room: z.string().nullable().optional(),
  guest: z.string().nullable().optional(),
  description: z.string(),
  status: z.enum(['resolved', 'unresolved', 'pending']),
});

const HandoverRequestSchema = z.object({
  hotel: z.object({
    id: z.string(),
    name: z.string(),
    timezone: z.string(),
  }),
  shift_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'shift_date must be YYYY-MM-DD'),
  events: z.array(EventSchema),
  night_log_text: z.string().optional(),
});

module.exports = { HandoverRequestSchema };
