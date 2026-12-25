const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cloudinary = require('cloudinary').v2;
const env = require('./env');

const isCloudinaryConfigured = Boolean(
  env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.cloudinaryCloudName,
    api_key: env.cloudinaryApiKey,
    api_secret: env.cloudinaryApiSecret,
    secure: true,
  });
}

const uploadsDir = path.resolve(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const mimeToExt = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

async function uploadProductImage(file) {
  if (!file) return null;

  if (isCloudinaryConfigured) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: env.cloudinaryFolder,
          resource_type: 'image',
          transformation: [{ width: 900, height: 900, crop: 'limit', quality: 'auto:good' }],
        },
        (error, result) => {
          if (error) return reject(error);
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            provider: 'cloudinary',
          });
        }
      );
      stream.end(file.buffer);
    });
  }

  // Safe local disk fallback when Cloudinary credentials are not set
  const ext = mimeToExt[file.mimetype] || '.jpg';
  const filename = `fruit-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const targetPath = path.join(uploadsDir, filename);
  await fs.promises.writeFile(targetPath, file.buffer);

  return {
    url: `/uploads/${filename}`,
    publicId: `local:${filename}`,
    provider: 'local',
  };
}

async function deleteProductImage(publicId) {
  if (!publicId) return;
  try {
    if (publicId.startsWith('local:')) {
      const filename = publicId.replace('local:', '');
      const targetPath = path.join(uploadsDir, path.basename(filename));
      if (fs.existsSync(targetPath)) {
        await fs.promises.unlink(targetPath);
      }
      return;
    }
    if (isCloudinaryConfigured) {
      await cloudinary.uploader.destroy(publicId);
    }
  } catch (err) {
    console.warn('Could not delete old image asset:', err.message);
  }
}

module.exports = {
  isCloudinaryConfigured,
  uploadsDir,
  uploadProductImage,
  deleteProductImage,
};
