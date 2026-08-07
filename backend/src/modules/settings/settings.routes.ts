import { Router } from 'express';
import { authenticate, resolveTenant, verifyTenantMembership, requirePermission } from '../../shared/middlewares';
import { SettingsController } from './settings.controller';
import { CATEGORY_PERMISSIONS, SETTINGS_PERMISSIONS, SETTINGS_CATEGORIES, SettingsCategory } from './settings.registry';

const router = Router();

function requireCategoryPermission(categoryParam = 'category') {
  return (req: any, res: any, next: any) => {
    const category = req.params[categoryParam] as SettingsCategory;
    if (!SETTINGS_CATEGORIES.includes(category)) return SettingsController.getCategory(req, res, next);
    return requirePermission(CATEGORY_PERMISSIONS[category])(req, res, next);
  };
}

router.use(authenticate, resolveTenant, verifyTenantMembership);

router.get('/', requirePermission(SETTINGS_PERMISSIONS.READ, SETTINGS_PERMISSIONS.ORGANIZATION_MANAGE), SettingsController.getAll);
router.get('/module-availability', requirePermission(SETTINGS_PERMISSIONS.READ, SETTINGS_PERMISSIONS.ORGANIZATION_MANAGE), SettingsController.getModuleAvailability);
router.get('/audit-history', requirePermission(SETTINGS_PERMISSIONS.READ, SETTINGS_PERMISSIONS.ORGANIZATION_MANAGE), SettingsController.getAuditHistory);
router.get('/:category', requirePermission(SETTINGS_PERMISSIONS.READ, SETTINGS_PERMISSIONS.ORGANIZATION_MANAGE), SettingsController.getCategory);
router.patch('/:category', requireCategoryPermission(), SettingsController.updateCategory);
router.post('/:category/reset', requireCategoryPermission(), SettingsController.resetCategory);

export const settingsRoutes = router;
