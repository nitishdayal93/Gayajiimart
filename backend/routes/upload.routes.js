import express from 'express';
import { upload } from '../services/upload.service.js';
import { processUploadedImage } from '../utils/cloudinary.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

const router = express.Router();

// @desc    Upload category image (Cloudinary-ready with local fallback)
// @route   POST /api/admin/upload
// @access  Private/Admin
router.post(
  '/upload',
  protect,
  authorize('admin', 'SUPER_ADMIN', 'PRODUCT_MANAGER'),
  upload.single('image'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No image file uploaded',
        });
      }

      const imageUrl = await processUploadedImage(req.file, req);

      res.status(200).json({
        success: true,
        message: 'Image uploaded successfully',
        data: {
          url: imageUrl,
          filename: req.file.filename,
        },
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Image upload failed',
      });
    }
  }
);

export default router;
