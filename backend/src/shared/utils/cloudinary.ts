import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { env } from '../config/env';
import { AppError } from './errors';

let isConfigured = false;

function cloudinaryConfigFromUrl() {
  if (!env.CLOUDINARY_URL) return null;

  try {
    const url = new URL(env.CLOUDINARY_URL);
    if (url.protocol !== 'cloudinary:' || !url.username || !url.password || !url.hostname) {
      return null;
    }

    return {
      cloud_name: url.hostname,
      api_key: decodeURIComponent(url.username),
      api_secret: decodeURIComponent(url.password),
    };
  } catch {
    return null;
  }
}

function configureCloudinary() {
  if (isConfigured) return;

  const urlConfig = cloudinaryConfigFromUrl();
  const explicitConfig =
    env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
      ? {
          cloud_name: env.CLOUDINARY_CLOUD_NAME,
          api_key: env.CLOUDINARY_API_KEY,
          api_secret: env.CLOUDINARY_API_SECRET,
        }
      : null;

  const config = explicitConfig || urlConfig;

  if (!config) {
    throw AppError.badRequest('Cloudinary is not configured. Add CLOUDINARY_URL or CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.');
  }

  cloudinary.config({
    ...config,
    secure: true,
  });

  isConfigured = true;
}

function sanitizeFileName(name: string) {
  return name
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'document';
}

export async function uploadDocumentToCloudinary(file: Express.Multer.File, tenantId: string): Promise<UploadApiResponse> {
  configureCloudinary();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `${env.CLOUDINARY_FOLDER}/${tenantId}`,
        public_id: `${Date.now()}-${sanitizeFileName(file.originalname)}`,
        resource_type: 'auto',
        use_filename: true,
        unique_filename: true,
      },
      (error, result) => {
        if (error || !result) {
          reject(AppError.badRequest(error?.message || 'Failed to upload file to Cloudinary'));
          return;
        }

        resolve(result);
      }
    );

    stream.end(file.buffer);
  });
}

export async function uploadCmsVideoToCloudinary(file: Express.Multer.File): Promise<UploadApiResponse> {
  configureCloudinary();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `${env.CLOUDINARY_FOLDER}/website-builder/videos`,
        public_id: `${Date.now()}-${sanitizeFileName(file.originalname)}`,
        resource_type: 'video',
        use_filename: true,
        unique_filename: true,
      },
      (error, result) => {
        if (error || !result) {
          reject(AppError.badRequest(error?.message || 'Failed to upload video to Cloudinary'));
          return;
        }

        resolve(result);
      }
    );

    stream.end(file.buffer);
  });
}
