const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { v2: cloudinary } = require('cloudinary');

const LOCAL_UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'products');

function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET &&
      process.env.CLOUDINARY_CLOUD_NAME !== 'your_cloud_name'
  );
}

function configureCloudinary() {
  if (!isCloudinaryConfigured()) {
    return false;
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return true;
}

function saveBufferLocally(buffer, mimeType, baseUrl) {
  fs.mkdirSync(LOCAL_UPLOAD_DIR, { recursive: true });
  const extMap = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
  };
  const ext = extMap[mimeType] || '.jpg';
  const filename = `product-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
  const fullPath = path.join(LOCAL_UPLOAD_DIR, filename);
  fs.writeFileSync(fullPath, buffer);

  const cleanBase = (baseUrl || `http://localhost:${process.env.PORT || 5000}`).replace(
    /\/+$/,
    ''
  );
  return {
    imageUrl: `${cleanBase}/uploads/products/${filename}`,
    imagePublicId: `local:${filename}`,
  };
}

function uploadBufferToCloudinary(
  buffer,
  folder = 'ar-pharmacy/products',
  fallbackOptions = null
) {
  if (!configureCloudinary()) {
    if (fallbackOptions) {
      return Promise.resolve(
        saveBufferLocally(buffer, fallbackOptions.mimeType, fallbackOptions.baseUrl)
      );
    }
    const err = new Error(
      'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
    );
    err.statusCode = 503;
    throw err;
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [
          { width: 1000, height: 1000, crop: 'limit' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        return resolve({
          imageUrl: result.secure_url,
          imagePublicId: result.public_id,
        });
      }
    );
    stream.end(buffer);
  });
}

async function deleteFromCloudinary(publicId) {
  if (!publicId) {
    return null;
  }
  if (publicId.startsWith('local:')) {
    const filename = publicId.slice(6);
    const fullPath = path.join(LOCAL_UPLOAD_DIR, filename);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
    return null;
  }
  if (!configureCloudinary()) {
    return null;
  }
  try {
    return await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.warn('Cloudinary cleanup warning:', err.message);
    return null;
  }
}

module.exports = {
  cloudinary,
  LOCAL_UPLOAD_DIR,
  isCloudinaryConfigured,
  configureCloudinary,
  uploadBufferToCloudinary,
  deleteFromCloudinary,
};
