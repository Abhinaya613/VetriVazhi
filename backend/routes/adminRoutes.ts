import { Router } from 'express';
import {
  getAdminStats,
  createOpportunity,
  updateOpportunity,
  deleteOpportunity,
  detectDuplicates,
  importOpportunities,
  updateOpportunityStatus,
  getAllSources,
  createSource,
  updateSource,
  deleteSource,
  triggerCollection,
  getAllUsers,
  getUserById,
  exportUsersToExcel,
  getEngagementStats,
  updateUserRole,
  getAuditLogs,
  approveOpportunity,
  rejectOpportunity,
  correctOpportunityDeadline,
  getNotificationDeliveryStats,
  getSyncErrors
} from '../controllers/adminController';
import { protect, adminOnly } from '../middleware/auth';

const router = Router();

// Protect all admin routes with server-side authorization
router.use(protect, adminOnly);

router.get('/stats', getAdminStats);
router.get('/engagement', getEngagementStats);

// Opportunity management & verification workflows
router.post('/opportunities', createOpportunity);
router.put('/opportunities/:id', updateOpportunity);
router.put('/opportunities/:id/status', updateOpportunityStatus);
router.post('/opportunities/:id/approve', approveOpportunity);
router.post('/opportunities/:id/reject', rejectOpportunity);
router.put('/opportunities/:id/deadline', correctOpportunityDeadline);
router.delete('/opportunities/:id', deleteOpportunity);
router.post('/opportunities/detect-duplicates', detectDuplicates);
router.post('/opportunities/import', importOpportunities);

// Source management & sync error reviews
router.get('/sources', getAllSources);
router.post('/sources', createSource);
router.put('/sources/:id', updateSource);
router.delete('/sources/:id', deleteSource);
router.post('/sources/:id/collect', triggerCollection);
router.get('/sync-errors', getSyncErrors);

// Notification delivery monitoring
router.get('/notifications/delivery-stats', getNotificationDeliveryStats);

// User, Excel Export & Role management
router.get('/users/export', exportUsersToExcel);
router.get('/users', getAllUsers);
router.get('/users/:id', getUserById);
router.put('/users/:id/role', updateUserRole);

// Audit logs
router.get('/audit-logs', getAuditLogs);

export default router;
