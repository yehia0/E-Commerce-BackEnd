const Product = require('../models/Product');

exports.getProducts = async (req, res, next) => {
  try {
    const {
      search,
      category,
      subCategory,
      gender,
      minPrice,
      maxPrice,
      sizes,
      colors,
      isNew,
      status,
      sort,
      page = 1,
      limit = 12
    } = req.query;

    let query = { isActive: true };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } }
      ];
    }

    if (category) {
      query.category = category;
    }

    if (subCategory) {
      query.subCategory = subCategory;
    }

    if (gender && gender !== 'all') {
      query.gender = gender;
    }

    if (status) {
      query.isActive = status === 'active';
    }

    if (minPrice || maxPrice) {
      query.price = {};
      const min = minPrice ? Number(minPrice) : null;
      const max = maxPrice ? Number(maxPrice) : null;
      
      if (min !== null && isNaN(min)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid minPrice value'
        });
      }
      if (max !== null && isNaN(max)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid maxPrice value'
        });
      }
      
      if (min !== null && min < 0) {
        return res.status(400).json({
          success: false,
          message: 'minPrice must be greater than 0'
        });
      }
      if (max !== null && max < 0) {
        return res.status(400).json({
          success: false,
          message: 'maxPrice must be greater than 0'
        });
      }
      
      if (min !== null) query.price.$gte = min;
      if (max !== null) query.price.$lte = max;
    }

    if (sizes) {
      const sizeArray = sizes.split(',');
      query.sizes = { $in: sizeArray };
    }

    if (colors) {
      const colorArray = colors.split(',');
      query.colors = { $in: colorArray };
    }

    if (isNew === 'true') {
      query.isNewArrival = true;
    }

    let sortOption = {};
    if (sort === 'price-asc') {
      sortOption = { price: 1 };
    } else if (sort === 'price-desc') {
      sortOption = { price: -1 };
    } else if (sort === 'newest') {
      sortOption = { createdAt: -1 };
    } else if (sort === 'rating' || sort === '-rating') {
      sortOption = { rating: -1, reviewCount: -1 };
    } else if (sort === 'popular') {
      sortOption = { soldCount: -1 };
    } else if (sort === 'name') {
      sortOption = { name: 1 };
    } else {
      sortOption = { createdAt: -1 };
    }

    let pageNum = parseInt(page) || 1;
    let limitNum = parseInt(limit) || 12;
    
    if (pageNum < 1) pageNum = 1;
    if (limitNum < 1 || limitNum > 100) limitNum = 12;

    const skip = (pageNum - 1) * limitNum;

    // Execute query with population and filtering
    const products = await Product.find(query)
      .populate({
        path: 'category',
        select: 'name slug isActive',
        match: { isActive: true }
      })
      .populate('subCategory', 'name slug')
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum);

    // Filter out products with inactive categories
    const activeProducts = products.filter(p => p.category !== null);

    const total = await Product.countDocuments(query);

    res.status(200).json({
      success: true,
      data: activeProducts,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.getProduct = async (req, res, next) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      isActive: true
    })
      .populate({
        path: 'category',
        select: 'name slug isActive'
      })
      .populate('subCategory', 'name slug');

    // Check if product exists and category is active
    if (!product || !product.category || !product.category.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.status(200).json({
      success: true,
      data: product
    });
  } catch (error) {
    next(error);
  }
};

exports.getProductBySlug = async (req, res, next) => {
  try {
    const product = await Product.findOne({ 
      slug: req.params.slug,
      isActive: true
    })
      .populate({
        path: 'category',
        select: 'name slug isActive'
      })
      .populate('subCategory', 'name slug');

    // Check if product exists and category is active
    if (!product || !product.category || !product.category.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.status(200).json({
      success: true,
      data: product
    });
  } catch (error) {
    next(error);
  }
};

exports.getBestSellers = async (req, res, next) => {
  try {
    const { gender = 'all', limit = 8 } = req.query;
    
    const query = { isActive: true, isFeatured: true };
    if (gender && gender !== 'all') {
      query.gender = gender;
    }

    const products = await Product.find(query)
      .populate({
        path: 'category',
        select: 'name slug isActive',
        match: { isActive: true }
      })
      .populate('subCategory', 'name slug')
      .sort({ soldCount: -1, rating: -1 })
      .limit(Number(limit));

    // Filter out products with inactive categories
    const activeProducts = products.filter(p => p.category !== null);

    res.status(200).json({
      success: true,
      count: activeProducts.length,
      data: activeProducts
    });
  } catch (error) {
    next(error);
  }
};

exports.getNewArrivals = async (req, res, next) => {
  try {
    const { gender = 'all', limit = 8 } = req.query;
    
    const query = { isActive: true, isNewArrival: true };
    if (gender && gender !== 'all') {
      query.gender = gender;
    }

    const products = await Product.find(query)
      .populate({
        path: 'category',
        select: 'name slug isActive',
        match: { isActive: true }
      })
      .populate('subCategory', 'name slug')
      .sort({ createdAt: -1 })
      .limit(Number(limit));

    // Filter out products with inactive categories
    const activeProducts = products.filter(p => p.category !== null);

    res.status(200).json({
      success: true,
      count: activeProducts.length,
      data: activeProducts
    });
  } catch (error) {
    next(error);
  }
};

exports.getRelatedProducts = async (req, res, next) => {
  try {
    const { limit = 4 } = req.query;
    
    const product = await Product.findById(req.params.id);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    const relatedProducts = await Product.find({
      _id: { $ne: product._id },
      category: product.category,
      isActive: true
    })
    .populate({
      path: 'category',
      select: 'name slug isActive',
      match: { isActive: true }
    })
    .populate('subCategory', 'name slug')
    .limit(Number(limit));

    // Filter out products with inactive categories
    const activeProducts = relatedProducts.filter(p => p.category !== null);

    res.status(200).json({
      success: true,
      count: activeProducts.length,
      data: activeProducts
    });
  } catch (error) {
    next(error);
  }
};