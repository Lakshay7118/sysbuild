import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(5001),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  REDIS_URL: z.string().default('redis://localhost:6379'),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  JWT_ACCESS_EXPIRY: z.string().default('15m'),
  JWT_REFRESH_EXPIRY: z.string().default('7d'),
  DISABLE_AUTH: z.coerce.boolean().default(false),

  CORS_ORIGIN: z.string().default('http://localhost:3001'),

  SMTP_HOST: z.string().default('smtp.gmail.com'),
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  SMTP_FROM: z.string().default('noreply@buildflow.io'),

  UPLOAD_DIR: z.string().default('./uploads'),
  MAX_FILE_SIZE: z.coerce.number().default(10485760), // 10MB
  CMS_VIDEO_MAX_SIZE: z.coerce.number().default(104857600), // 100MB

  CLOUDINARY_CLOUD_NAME: z.string().default(''),
  CLOUDINARY_API_KEY: z.string().default(''),
  CLOUDINARY_API_SECRET: z.string().default(''),
  CLOUDINARY_URL: z.string().default(''),
  CLOUDINARY_FOLDER: z.string().default('buildflow-erp/documents'),

  APP_NAME: z.string().default('BuildFlow ERP'),
  APP_URL: z.string().default('http://localhost:5001'),
  FRONTEND_URL: z.string().default('http://localhost:3001'),
  LANDING_PAGE_URL: z.string().default('http://localhost:3000'),

  RAZORPAY_KEY_ID: z.string().default('rzp_test_buildflow_key'),
  RAZORPAY_KEY_SECRET: z.string().default('buildflow_razorpay_secret_12345'),
  RAZORPAY_WEBHOOK_SECRET: z.string().default('buildflow_webhook_secret_12345'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export type Env = z.infer<typeof envSchema>;
