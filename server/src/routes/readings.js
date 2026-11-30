import express from 'express';
import {
  createReading,
  getReadings,
  updateReading,
  deleteReading
} from '../controllers/readingsController.js';
import { authenticateToken } from '../middleware/auth.js';
import { validateReading } from '../middleware/validateReading.js';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

router.post('/', validateReading, createReading);
router.get('/', getReadings);
router.put('/:id', validateReading, updateReading);
router.delete('/:id', deleteReading);

export default router;