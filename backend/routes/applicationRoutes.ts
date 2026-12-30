import { Router } from 'express';
import {
  getUserApplications,
  getApplicationById,
  createOrTrackApplication,
  updateApplication,
  deleteApplication
} from '../controllers/applicationController';
import { protect } from '../middleware/auth';

const router = Router();

router.use(protect);

router.get('/', getUserApplications);
router.post('/', createOrTrackApplication);
router.get('/:id', getApplicationById);
router.put('/:id', updateApplication);
router.delete('/:id', deleteApplication);

export default router;
