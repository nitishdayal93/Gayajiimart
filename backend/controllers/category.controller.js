import Category from '../models/category.model.js';
import generateSlug from '../utils/slugify.js';

// Helper to check for circular category hierarchy
const isCircularParent = async (categoryId, targetParentId) => {
  if (!targetParentId) return false;
  if (categoryId.toString() === targetParentId.toString()) return true;

  let currentParentId = targetParentId;
  while (currentParentId) {
    const parentCategory = await Category.findById(currentParentId);
    if (!parentCategory || !parentCategory.parentCategory) break;
    if (parentCategory.parentCategory.toString() === categoryId.toString()) {
      return true;
    }
    currentParentId = parentCategory.parentCategory;
  }
  return false;
};

const DEFAULT_5_CATEGORIES = [
  {
    name: 'Organic Vegetables',
    slug: 'organic-vegetables',
    description: 'Fresh organic vegetables harvested daily.',
    image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80',
    displayOrder: 1,
    status: 'active',
    parentCategory: null
  },
  {
    name: 'Fresh Fruits',
    slug: 'fresh-fruits',
    description: 'Handpicked seasonal and tropical fresh fruits.',
    image: 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?auto=format&fit=crop&w=800&q=80',
    displayOrder: 2,
    status: 'active',
    parentCategory: null
  },
  {
    name: 'Dairy and Authentic Sweets',
    slug: 'dairy-and-authentic-sweets',
    description: 'Fresh dairy products and traditional authentic Indian sweets.',
    image: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=800&q=80',
    displayOrder: 3,
    status: 'active',
    parentCategory: null
  },
  {
    name: 'Organic Groceries',
    slug: 'organic-groceries',
    description: 'Unpolished pulses, grains, rice, flour, and daily pantry staples.',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80',
    displayOrder: 4,
    status: 'active',
    parentCategory: null
  },
  {
    name: 'Electrical Items',
    slug: 'electrical-items',
    description: 'LED bulbs, switches, sockets, extension boards, and electrical accessories.',
    image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=80',
    displayOrder: 5,
    status: 'active',
    parentCategory: null
  }
];

const ensureDefaultCategories = async () => {
  try {
    const count = await Category.countDocuments();
    if (count === 0) {
      console.log('📦 Auto-seeding 5 final store categories into MongoDB...');
      await Category.insertMany(DEFAULT_5_CATEGORIES);
    }
  } catch (err) {
    console.error('Error ensuring default categories:', err);
  }
};

// @desc    Get all active categories for public customer site
// @route   GET /api/categories
// @access  Public
export const getActiveCategories = async (req, res) => {
  try {
    await ensureDefaultCategories();
    const categories = await Category.find({ status: 'active' })
      .populate('parentCategory', 'name slug')
      .sort({ displayOrder: 1, name: 1 })
      .lean();

    res.status(200).json({
      success: true,
      message: 'Active categories fetched successfully',
      count: categories.length,
      data: categories,
      categories: categories,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// @desc    Get category details by slug with subcategories
// @route   GET /api/categories/:slug
// @access  Public
export const getCategoryBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const category = await Category.findOne({ slug: slug.toLowerCase(), status: 'active' })
      .populate('parentCategory', 'name slug')
      .lean();

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    // Fetch active subcategories for this category
    const subcategories = await Category.find({
      parentCategory: category._id,
      status: 'active',
    }).sort({ displayOrder: 1, name: 1 }).lean();

    res.status(200).json({
      success: true,
      message: 'Category details fetched successfully',
      data: {
        ...category,
        subcategories,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// @desc    Get all categories for admin (Active & Inactive, searchable)
// @route   GET /api/admin/categories
// @access  Private/Admin
export const getAllCategoriesAdmin = async (req, res) => {
  try {
    await ensureDefaultCategories();
    const { search } = req.query;
    let query = {};

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      query = {
        $or: [{ name: searchRegex }, { slug: searchRegex }],
      };
    }

    const categories = await Category.find(query)
      .populate('parentCategory', 'name slug')
      .sort({ displayOrder: 1, createdAt: -1 })
      .lean();

    // Attach subcategory count for each category
    const categoriesWithSubcount = await Promise.all(
      categories.map(async (cat) => {
        const subCount = await Category.countDocuments({ parentCategory: cat._id });
        return {
          ...cat,
          subcategoriesCount: subCount,
        };
      })
    );

    res.status(200).json({
      success: true,
      message: 'Admin categories fetched successfully',
      count: categoriesWithSubcount.length,
      data: categoriesWithSubcount,
      categories: categoriesWithSubcount,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// @desc    Create a new category or subcategory
// @route   POST /api/admin/categories
// @access  Private/Admin
export const createCategory = async (req, res) => {
  try {
    const { name, description, parentCategory, image, displayOrder, status } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }

    const slug = generateSlug(name);
    const existingCategory = await Category.findOne({ slug });
    if (existingCategory) {
      return res.status(400).json({ success: false, message: `Category with slug '${slug}' already exists` });
    }

    let validParent = null;
    if (parentCategory) {
      const parentExists = await Category.findById(parentCategory);
      if (!parentExists) {
        return res.status(400).json({ success: false, message: 'Selected parent category does not exist' });
      }
      validParent = parentExists._id;
    }

    const category = await Category.create({
      name: name.trim(),
      slug,
      description: description ? description.trim() : '',
      image: image ? image.trim() : '',
      displayOrder: displayOrder !== undefined ? Number(displayOrder) : 0,
      status: status === 'inactive' ? 'inactive' : 'active',
      parentCategory: validParent,
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: category,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// @desc    Update category details
// @route   PUT /api/admin/categories/:id
// @access  Private/Admin
export const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, parentCategory, image, displayOrder, status } = req.body;

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    if (name && name.trim() && name.trim() !== category.name) {
      const newSlug = generateSlug(name);
      const existingSlug = await Category.findOne({ slug: newSlug, _id: { $ne: id } });
      if (existingSlug) {
        return res.status(400).json({ success: false, message: `Category with slug '${newSlug}' already exists` });
      }
      category.name = name.trim();
      category.slug = newSlug;
    }

    // Check parent category hierarchy rules
    if (parentCategory !== undefined) {
      if (parentCategory && parentCategory.toString() === id.toString()) {
        return res.status(400).json({ success: false, message: 'A category cannot be its own parent' });
      }

      if (parentCategory) {
        const parentExists = await Category.findById(parentCategory);
        if (!parentExists) {
          return res.status(400).json({ success: false, message: 'Selected parent category does not exist' });
        }

        const isCircular = await isCircularParent(id, parentCategory);
        if (isCircular) {
          return res.status(400).json({
            success: false,
            message: 'Circular category hierarchy detected. A category cannot have its subcategory as a parent.',
          });
        }
        category.parentCategory = parentExists._id;
      } else {
        category.parentCategory = null;
      }
    }

    if (description !== undefined) category.description = description.trim();
    if (image !== undefined) category.image = image.trim();
    if (displayOrder !== undefined) category.displayOrder = Number(displayOrder);
    if (status) category.status = status === 'inactive' ? 'inactive' : 'active';

    await category.save();

    res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      data: category,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// @desc    Delete category
// @route   DELETE /api/admin/categories/:id
// @access  Private/Admin
export const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const category = await Category.findById(id);

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    // Check if category contains subcategories
    const childCount = await Category.countDocuments({ parentCategory: id });
    if (childCount > 0) {
      return res.status(400).json({
        success: false,
        message: `This category contains ${childCount} subcategory(ies). Move or delete subcategories first.`,
      });
    }

    await Category.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: `Category '${category.name}' deleted successfully`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// @desc    Toggle category status (Active / Inactive)
// @route   PATCH /api/admin/categories/:id/status
// @access  Private/Admin
export const toggleCategoryStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const category = await Category.findById(id);

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    category.status = category.status === 'active' ? 'inactive' : 'active';
    await category.save();

    res.status(200).json({
      success: true,
      message: `Category status updated to '${category.status}'`,
      data: category,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};
