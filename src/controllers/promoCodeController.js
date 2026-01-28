const PromoCode = require('../models/PromoCode');

exports.validatePromoCode = async (req, res, next) => {
  try {
    const { code, orderAmount } = req.body;

    if (!code || !orderAmount) {
      return res.status(400).json({
        success: false,
        message: 'Please provide code and order amount'
      });
    }

    const promoCode = await PromoCode.findOne({ code: code.toUpperCase() });

    if (!promoCode) {
      return res.status(404).json({
        success: false,
        message: 'Invalid promo code'
      });
    }

    if (!promoCode.isValid()) {
      return res.status(400).json({
        success: false,
        message: 'This promo code is expired or no longer valid'
      });
    }

    if (orderAmount < promoCode.minOrderAmount) {
      return res.status(400).json({
        success: false,
        message: `Minimum order amount is ${promoCode.minOrderAmount} EGP`
      });
    }

    const discount = promoCode.calculateDiscount(orderAmount);

    res.status(200).json({
      success: true,
      message: 'Promo code applied successfully',
      data: {
        code: promoCode.code,
        discountType: promoCode.discountType,
        discountValue: promoCode.discountValue,
        discount: Math.round(discount * 100) / 100,
        finalAmount: Math.round((orderAmount - discount) * 100) / 100
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.createPromoCode = async (req, res, next) => {
  try {
    const promoCode = await PromoCode.create(req.body);

    res.status(201).json({
      success: true,
      message: 'Promo code created successfully',
      data: promoCode
    });
  } catch (error) {
    next(error);
  }
};

exports.getPromoCodes = async (req, res, next) => {
  try {
    const promoCodes = await PromoCode.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: promoCodes.length,
      data: promoCodes
    });
  } catch (error) {
    next(error);
  }
};

exports.deletePromoCode = async (req, res, next) => {
  try {
    const promoCode = await PromoCode.findByIdAndDelete(req.params.id);

    if (!promoCode) {
      return res.status(404).json({
        success: false,
        message: 'Promo code not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Promo code deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};