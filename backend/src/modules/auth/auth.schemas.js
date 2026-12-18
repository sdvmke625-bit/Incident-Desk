import { z } from 'zod';
export const registerSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().email().max(254),
    password: z.string().min(10).max(128),
  }),
});
export const loginSchema = z.object({
  body: z.object({ email: z.string().email(), password: z.string().min(1).max(128) }),
});
