const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const { generateSalesReportData } = require('../../services/reportService');

/**
 * @desc    Get sales report (JSON)
 * @route   GET /api/admin/reports/sales
 * @access  Private/Admin
 */
exports.getSalesReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const reportData = await generateSalesReportData(startDate, endDate);

    res.status(200).json({
      success: true,
      data: reportData
    });
  } catch (error) {
    console.error('Error generating report:', error);
    next(error);
  }
};

/**
 * @desc    Export sales report as PDF
 * @route   GET /api/admin/reports/sales/pdf
 * @access  Private/Admin
 */
exports.exportSalesReportPDF = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const reportData = await generateSalesReportData(startDate, endDate);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition', 
      `attachment; filename=sales-report-${Date.now()}.pdf`
    );

    const doc = new PDFDocument({ margin: 50 });
    
    // Handle errors from the document
    doc.on('error', (error) => {
      if (!res.headersSent) {
        res.status(500).json({ success: false, message: 'Error generating PDF' });
      }
    });

    doc.pipe(res);

    // Header
    doc.fontSize(24).text('Sales Report', { align: 'center' }).moveDown();
    doc.fontSize(12)
       .text(`Period: ${reportData.summary.dateRange.from} to ${reportData.summary.dateRange.to}`, { align: 'center' })
       .text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' })
       .moveDown(2);

    // Summary
    doc.fontSize(16).text('Summary', { underline: true }).moveDown(0.5);
    doc.fontSize(12)
       .text(`Total Revenue: ${reportData.summary.totalRevenue} EGP`, { bold: true })
       .text(`Total Orders: ${reportData.summary.totalOrders}`)
       .text(`Average Order Value: ${reportData.summary.averageOrderValue} EGP`)
       .moveDown(2);

    // Get Order Items for detailed product information
    const OrderItem = require('../../models/OrderItem');
    const orderIds = reportData.orders.map(o => o._id);
    let orderItems = [];
    if (orderIds.length > 0) {
      orderItems = await OrderItem.find({ order: { $in: orderIds } })
        .populate('product', 'name')
        .sort({ createdAt: -1 });
    }

    // Products Sold Details
    if (orderItems && orderItems.length > 0) {
      doc.fontSize(16).text('Products Sold', { underline: true }).moveDown(0.5);
      doc.fontSize(9);
      orderItems.slice(0, 100).forEach((item, index) => {
        const productName = item.product?.name || item.productName || 'Unknown Product';
        const color = item.color ? ` - ${item.color}` : '';
        const size = item.size ? ` (${item.size})` : '';
        doc.text(
          `${index + 1}. ${productName}${size}${color} x${item.quantity} - ${item.price} EGP = ${Math.round(item.price * item.quantity)} EGP`
        );
      });
      if (orderItems.length > 100) {
        doc.text(`... and ${orderItems.length - 100} more items`);
      }
      doc.moveDown(1);
    }

    // Top Products
    doc.fontSize(16).text('Top 10 Products', { underline: true }).moveDown(0.5);
    doc.fontSize(10);
    if (reportData.topProducts.length > 0) {
      reportData.topProducts.forEach((product, index) => {
        doc.text(
          `${index + 1}. ${product.name} - Qty: ${product.quantity} - Revenue: ${Math.round(product.revenue)} EGP`
        );
      });
    } else {
      doc.text('No product data available for this period');
    }
    doc.moveDown(2);

    // Orders by Status
    doc.fontSize(16).text('Orders by Status', { underline: true }).moveDown(0.5);
    doc.fontSize(10);
    Object.entries(reportData.ordersByStatus).forEach(([status, count]) => {
      doc.text(`${status}: ${count} orders`);
    });
    doc.moveDown(2);

    // Daily Sales
    doc.fontSize(16).text('Daily Sales', { underline: true }).moveDown(0.5);
    doc.fontSize(10);
    const sortedDates = Object.keys(reportData.salesByDate).sort().reverse().slice(0, 30);
    sortedDates.forEach(date => {
      const data = reportData.salesByDate[date];
      doc.text(`${date}: ${data.count} orders - ${Math.round(data.total)} EGP`);
    });

    // Recent Orders
    if (reportData.orders.length > 0) {
      doc.addPage();
      doc.fontSize(16).text('Recent Orders', { underline: true }).moveDown(0.5);
      doc.fontSize(8);
      reportData.orders.slice(0, 50).forEach((order, index) => {
        const customerName = `${order.user?.firstName || ''} ${order.user?.lastName || ''}`.trim() || 'N/A';
        doc.text(
          `${index + 1}. Order #${order.orderId || order._id.toString().slice(-6)} - ` +
          `${customerName} - ${order.finalAmount} EGP - ` +
          `${new Date(order.createdAt).toLocaleDateString()}`
        );
      });
    }

    doc.fontSize(8).moveDown(2).text('End of Report', { align: 'center' });
    doc.end();

  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Export sales report as Excel
 * @route   GET /api/admin/reports/sales/excel
 * @access  Private/Admin
 */
exports.exportSalesReportExcel = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const reportData = await generateSalesReportData(startDate, endDate);

    const workbook = new ExcelJS.Workbook();

    // Summary Sheet
    const summarySheet = workbook.addWorksheet('Summary');
    summarySheet.columns = [
      { header: 'Metric', key: 'metric', width: 30 },
      { header: 'Value', key: 'value', width: 20 }
    ];
    summarySheet.addRows([
      { metric: 'Report Period From', value: reportData.summary.dateRange.from },
      { metric: 'Report Period To', value: reportData.summary.dateRange.to },
      { metric: 'Total Revenue (EGP)', value: reportData.summary.totalRevenue },
      { metric: 'Total Orders', value: reportData.summary.totalOrders },
      { metric: 'Average Order Value (EGP)', value: reportData.summary.averageOrderValue },
      { metric: 'Generated At', value: new Date().toLocaleString() }
    ]);
    summarySheet.getRow(1).font = { bold: true };
    summarySheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    // Orders Sheet
    const ordersSheet = workbook.addWorksheet('Orders');
    ordersSheet.columns = [
      { header: 'Order Number', key: 'orderNumber', width: 20 },
      { header: 'Customer Name', key: 'customerName', width: 25 },
      { header: 'Email', key: 'email', width: 30 },
      { header: 'Phone', key: 'phone', width: 15 },
      { header: 'Amount (EGP)', key: 'amount', width: 15 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Date', key: 'date', width: 20 }
    ];
    reportData.orders.forEach(order => {
      ordersSheet.addRow({
        orderNumber: order.orderId || order._id.toString().slice(-8),
        customerName: `${order.user?.firstName || ''} ${order.user?.lastName || ''}`.trim() || 'N/A',
        email: order.user?.email || 'N/A',
        phone: order.phone || order.user?.phone || 'N/A',
        amount: order.finalAmount,
        status: order.status,
        date: new Date(order.createdAt).toLocaleString()
      });
    });
    ordersSheet.getRow(1).font = { bold: true };
    ordersSheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    // Get Order Items for detailed product information
    const OrderItem = require('../../models/OrderItem');
    const orderIds = reportData.orders.map(o => o._id);
    let orderItems = [];
    if (orderIds.length > 0) {
      orderItems = await OrderItem.find({ order: { $in: orderIds } })
        .populate('product', 'name')
        .sort({ createdAt: -1 });
    }

    // Order Items Details Sheet
    const itemsSheet = workbook.addWorksheet('Order Items');
    itemsSheet.columns = [
      { header: 'Order ID', key: 'orderId', width: 15 },
      { header: 'Product Name', key: 'productName', width: 40 },
      { header: 'Quantity', key: 'quantity', width: 12 },
      { header: 'Price (EGP)', key: 'price', width: 15 },
      { header: 'Size', key: 'size', width: 10 },
      { header: 'Color', key: 'color', width: 15 },
      { header: 'Subtotal (EGP)', key: 'subtotal', width: 15 }
    ];
    
    if (orderItems && orderItems.length > 0) {
      orderItems.forEach(item => {
        const productName = item.product?.name || item.productName || 'Unknown Product';
        itemsSheet.addRow({
          orderId: item.order.toString().slice(-8),
          productName: productName,
          quantity: item.quantity || 0,
          price: item.price || 0,
          size: item.size || 'N/A',
          color: item.color || 'N/A',
          subtotal: Math.round((item.price * item.quantity) * 100) / 100
        });
      });
    } else {
      itemsSheet.addRow({
        orderId: '-',
        productName: 'No items found',
        quantity: '-',
        price: '-',
        size: '-',
        color: '-',
        subtotal: '-'
      });
    }
    itemsSheet.getRow(1).font = { bold: true };
    itemsSheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    // Products Sheet
    const productsSheet = workbook.addWorksheet('Top Products');
    productsSheet.columns = [
      { header: 'Rank', key: 'rank', width: 10 },
      { header: 'Product Name', key: 'name', width: 40 },
      { header: 'Quantity Sold', key: 'quantity', width: 15 },
      { header: 'Revenue (EGP)', key: 'revenue', width: 15 }
    ];
    if (reportData.topProducts.length > 0) {
      reportData.topProducts.forEach((product, index) => {
        productsSheet.addRow({
          rank: index + 1,
          name: product.name,
          quantity: product.quantity,
          revenue: Math.round(product.revenue * 100) / 100
        });
      });
    } else {
      productsSheet.addRow({
        rank: '-',
        name: 'No product data available for this period',
        quantity: '-',
        revenue: '-'
      });
    }
    productsSheet.getRow(1).font = { bold: true };
    productsSheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    // Daily Sales Sheet
    const dailySheet = workbook.addWorksheet('Daily Sales');
    dailySheet.columns = [
      { header: 'Date', key: 'date', width: 15 },
      { header: 'Orders Count', key: 'count', width: 15 },
      { header: 'Total Revenue (EGP)', key: 'total', width: 20 }
    ];
    Object.entries(reportData.salesByDate)
      .sort(([a], [b]) => b.localeCompare(a))
      .forEach(([date, data]) => {
        dailySheet.addRow({
          date,
          count: data.count,
          total: Math.round(data.total * 100) / 100
        });
      });
    dailySheet.getRow(1).font = { bold: true };
    dailySheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=sales-report-${Date.now()}.xlsx`
    );

    // Handle response errors
    res.on('error', () => {
      // Error handling for response stream
    });

    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    next(error);
  }
};