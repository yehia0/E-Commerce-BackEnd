const SubCategory = require('../models/SubCategory');
const Product = require('../models/Product');

/**
 * @desc    Get all subcategories
 * @route   GET /api/subcategories
 * @access  Public
 */
exports.getAllSubCategories = async (req, res, next) => {
  try {
    const subCategories = await SubCategory.find({ isActive: true })
      .populate('category', 'name slug gender');

    res.status(200).json({
      success: true,
      count: subCategories.length,
      data: subCategories
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get subcategories by category ID
 * @route   GET /api/categories/:id/subcategories
 * @access  Public
 */
exports.getSubCategoriesByCategory = async (req, res, next) => {
  try {
    const subCategories = await SubCategory.find({
      category: req.params.id,
      isActive: true
    }).populate('category', 'name slug');

    res.status(200).json({
      success: true,
      count: subCategories.length,
      data: subCategories
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single subcategory
 * @route   GET /api/subcategories/:id
 * @access  Public
 */
exports.getSubCategory = async (req, res, next) => {
  try {
    const subcategory = await SubCategory.findById(req.params.id)
      .populate('category', 'name slug gender');

    if (!subcategory) {
      return res.status(404).json({
        success: false,
        message: 'Subcategory not found'
      });
    }

    res.status(200).json({
      success: true,
      data: subcategory
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get products by subcategory
 * @route   GET /api/subcategories/:id/products
 * @access  Public
 */
exports.getSubcategoryProducts = async (req, res, next) => {
  try {
    const { page = 1, limit = 12, sort } = req.query;
    const skip = (page - 1) * limit;

    let sortOption = { createdAt: -1 };
    if (sort === 'price-asc') sortOption = { price: 1 };
    if (sort === 'price-desc') sortOption = { price: -1 };
    if (sort === 'rating') sortOption = { rating: -1 };

    const products = await Product.find({
      subCategory: req.params.id,
      isActive: true
    })
    .populate('category', 'name slug')
    .populate('subCategory', 'name slug')
    .sort(sortOption)
    .limit(Number(limit))
    .skip(skip);

    const total = await Product.countDocuments({
      subCategory: req.params.id,
      isActive: true
    });

    res.status(200).json({
      success: true,
      count: products.length,
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
      data: products
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create subcategory
 * @route   POST /api/subcategories
 * @access  Private/Admin
 */
exports.createSubCategory = async (req, res, next) => {
  try {
    const subCategory = await SubCategory.create(req.body);

    res.status(201).json({
      success: true,
      message: 'Subcategory created successfully',
      data: subCategory
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create subcategory under specific category
 * @route   POST /api/categories/:id/subcategories
 * @access  Private/Admin
 */
exports.createSubCategoryUnderCategory = async (req, res, next) => {
  try {
    const subCategory = await SubCategory.create({
      ...req.body,
      category: req.params.id
    });

    res.status(201).json({
      success: true,
      message: 'Subcategory created successfully',
      data: subCategory
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update subcategory
 * @route   PUT /api/subcategories/:id
 * @access  Private/Admin
 */
exports.updateSubCategory = async (req, res, next) => {
  try {
    const subcategory = await SubCategory.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    ).populate('category', 'name slug');

    if (!subcategory) {
      return res.status(404).json({
        success: false,
        message: 'Subcategory not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Subcategory updated successfully',
      data: subcategory
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete subcategory (soft delete)
 * @route   DELETE /api/subcategories/:id
 * @access  Private/Admin
 */
exports.deleteSubCategory = async (req, res, next) => {
  try {
    const subcategory = await SubCategory.findById(req.params.id);

    if (!subcategory) {
      return res.status(404).json({
        success: false,
        message: 'Subcategory not found'
      });
    }

    // Soft delete
    subcategory.isActive = false;
    await subcategory.save();

    res.status(200).json({
      success: true,
      message: 'Subcategory deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};