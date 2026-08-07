import { Request, Response, NextFunction } from 'express';
import { WebsiteBuilderService } from './website-builder.service';
import { uploadCmsVideoToCloudinary } from '../../shared/utils/cloudinary';

const service = new WebsiteBuilderService();

function extractSlug(slugParam: any): string {
  if (Array.isArray(slugParam)) return slugParam[0] || 'home';
  if (typeof slugParam === 'string' && slugParam.trim()) return slugParam;
  return 'home';
}

export class WebsiteBuilderController {
  async getDraft(req: Request, res: Response, next: NextFunction) {
    try {
      const slug = extractSlug(req.params.slug);
      const page = await service.getDraftPage(slug);
      return res.json({ success: true, data: page });
    } catch (err) {
      next(err);
    }
  }

  async saveDraft(req: Request, res: Response, next: NextFunction) {
    try {
      const slug = extractSlug(req.params.slug);
      const { draftData, title } = req.body;
      const page = await service.saveDraftPage(slug, draftData, title);
      return res.json({ success: true, data: page, message: 'Draft saved successfully' });
    } catch (err) {
      next(err);
    }
  }

  async validateDraft(req: Request, res: Response, next: NextFunction) {
    try {
      const { draftData } = req.body;
      const report = await service.validateDraftPage(draftData);
      return res.json({ success: true, data: report });
    } catch (err) {
      next(err);
    }
  }

  async uploadHeroVideo(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, error: { message: 'Choose a hero video file to upload.' } });
      }

      const upload = await uploadCmsVideoToCloudinary(req.file);
      return res.json({
        success: true,
        data: {
          url: upload.secure_url,
          publicId: upload.public_id,
          width: upload.width,
          height: upload.height,
          duration: upload.duration,
          format: upload.format,
          bytes: upload.bytes,
        },
        message: 'Hero video uploaded to Cloudinary successfully',
      });
    } catch (err) {
      next(err);
    }
  }

  async publish(req: Request, res: Response, next: NextFunction) {
    try {
      const slug = extractSlug(req.params.slug);
      const result = await service.publishPage(slug);
      return res.json({ success: true, data: result, message: 'Website updated and published live!' });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: { message: err.message } });
    }
  }

  async getPublic(req: Request, res: Response, next: NextFunction) {
    try {
      const slug = extractSlug(req.params.slug);
      const data = await service.getPublicPage(slug);
      return res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
}
