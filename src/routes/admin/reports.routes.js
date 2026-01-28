const express = require('express');
const router = express.Router();
const {
  getSalesReport,
  exportSalesReportPDF,
  exportSalesReportExcel
} = require('../../controllers/admin/reportsController');

const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/admin');

// GET /api/admin/reports/sales (JSON)
router.get('/sales', protect, authorize('admin'), getSalesReport);

// GET /api/admin/reports/sales/pdf (PDF file)
router.get('/sales/pdf', exportSalesReportPDF);

// GET /api/admin/reports/sales/excel (Excel file)
router.get('/sales/excel', exportSalesReportExcel);

module.exports = router;