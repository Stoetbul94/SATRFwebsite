import { z } from 'zod';

export const CONTACT_MESSAGES_COLLECTION = 'contactMessages';

export const contactMessageSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  subject: z.string().trim().min(5).max(200),
  category: z
    .enum(['general', 'technical', 'billing', 'bug', 'feature', 'other'])
    .default('general'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  message: z.string().trim().min(10).max(5000),
});

export type ContactMessageStatus = 'new' | 'handled';

export interface ContactMessage extends z.infer<typeof contactMessageSchema> {
  id: string;
  status: ContactMessageStatus;
  createdAt: string;
}
