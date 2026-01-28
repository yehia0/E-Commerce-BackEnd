const Product = require('../../models/Product');
const {
  getBasicCounts,
  calculateTotalRevenue,
  calculateRevenueForDays,
  getRecentOrdersWithItems,
  calculateTopProducts
} = require('../../services/statsService');

/**
 * @desc    Get dashboard statistics
 * @route   GET /api/admin/dashboard
 * @access  Private/Admin
 */
exports.getDashboardStats = async (req, res, next) => {
  try {
    // Get all stats in parallel
    const [
      basicCounts,
      totalRevenue,
      revenue30Days,
      lowStockCount,
      recentOrders,
      topProducts
    ] = await Promise.all([
      getBasicCounts(),
      calculateTotalRevenue(),
      calculateRevenueForDays(30),
      Product.countDocuments({ stock: { $lte: 3, $gt: 0 }, isActive: true }),
      getRecentOrdersWithItems(5),
      calculateTopProducts(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), 5)
    ]);

    res.status(200).json({
      success: true,
      data: {
        ...basicCounts,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        revenue30Days: Math.round(revenue30Days * 100) / 100,
        lowStockProducts: lowStockCount,
        recentOrders,
        topProducts
      }
    });
  } catch (error) {
    console.error('getDashboardStats Error:', error);
    next(error);
  }
};

/**
 * @desc    Get top selling products
 * @route   GET /api/admin/top-products
 * @access  Private/Admin
 */
exports.getTopSellingProducts = async (req, res, next) => {
  try {
    const { limit = 5, period = '30days' } = req.query;

    // Calculate start date based on period
    let startDate = null;
    if (period !== 'all') {
      const now = new Date();
      switch(period) {
        case '7days':
          startDate = new Date(now.setDate(now.getDate() - 7));
          break;
        case '30days':
          startDate = new Date(now.setDate(now.getDate() - 30));
          break;
        case '90days':
          startDate = new Date(now.setDate(now.getDate() - 90));
          break;
        case 'year':
          startDate = new Date(now.setFullYear(now.getFullYear() - 1));
          break;
      }
    }

    const topProducts = await calculateTopProducts(startDate, parseInt(limit));

    res.status(200).json({
      success: true,
      count: topProducts.length,
      data: topProducts
    });

  } catch (error) {
    console.error('getTopSellingProducts Error:', error);
    next(error);
  }
};