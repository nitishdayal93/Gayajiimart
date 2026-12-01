import path from 'path';
import fs from 'fs';

/**
 * Image Upload Abstraction Service for Gaya Jii Mart.
 * Handles local disk storage uploads and provides Cloudinary-ready hooks.
 * Does not save large binary blobs inside MongoDB.
 */
export const processUploadedImage = async (file, req) => {
  if (!file) return null;

  // If Cloudinary credentials are set in process.env, upload can be routed to Cloudinary
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (cloudName && apiKey && apiSecret) {
    try {
      // Dynamic import to allow optional Cloudinary usage
      const { v2: cloudinary } = await import('cloudinary');
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
      });

      const uploadResult = await cloudinary.uploader.upload(file.path, {
        folder: 'gayajiimart/categories',
      });

      // Remove temp local file after successful upload to Cloudinary
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }

      return uploadResult.secure_url;
    } catch (err) {
      console.warn('Cloudinary upload fallback to local storage:', err.message);
    }
  }

  // Fallback to local uploads URL
  const protocol = req.protocol;
  const host = req.get('host');
  const relativePath = `/uploads/${file.filename}`;
  
  return `${protocol}://${host}${relativePath}`;
};
