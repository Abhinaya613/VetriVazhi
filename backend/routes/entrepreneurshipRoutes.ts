import { Router } from 'express';
import {
  getEntrepreneurshipOpportunities,
  getEntrepreneurshipCategories,
  getEntrepreneurshipSources,
  getRecommendedEntrepreneurship,
  getEntrepreneurshipOpportunityById
} from '../controllers/entrepreneurshipController';
import { protect } from '../middleware/auth';

const router = Router();

// Public routes
router.get('/', getEntrepreneurshipOpportunities);
router.get('/categories', getEntrepreneurshipCategories);
router.get('/sources', getEntrepreneurshipSources);
router.get('/recommended', protect, getRecommendedEntrepreneurship);
router.get('/:id', getEntrepreneurshipOpportunityById);

export default router;
