import express from 'express';
import { getReportsOverview, exportSalesReportCSV } from '../controllers/report.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

const router = express.Router();

// Admin protection for all report routes
router.use(protect);
router.use(authorize('admin', 'SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER'));

router.get('/overview', getReportsOverview);
router.get('/export', exportSalesReportCSV);

export default router;
