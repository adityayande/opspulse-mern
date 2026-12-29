import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import authRoutes from './authRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import serviceRoutes from './serviceRoutes.js';
import runbookRoutes from './runbookRoutes.js';
import incidentRoutes from './incidentRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/services', serviceRoutes);
router.use('/runbooks', runbookRoutes);
router.use('/incidents', incidentRoutes);

export default router;
