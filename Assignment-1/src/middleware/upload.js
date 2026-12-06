const multer = require('multer');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const uploadDirectory = path.join(__dirname, '..', '..', 'uploads');
fs.mkdirSync(uploadDirectory, { recursive: true });
const extensions = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadDirectory),
  filename: (_req, file, callback) => callback(null, `${crypto.randomUUID()}${extensions[file.mimetype] || ''}`),
});

const receiveFile = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!extensions[file.mimetype]) return callback(new Error('Only JPEG, PNG, and WebP images are allowed'));
    return callback(null, true);
  },
}).single('profile_picture');

function isSupportedImage(buffer, mimetype) {
  if (mimetype === 'image/jpeg') return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mimetype === 'image/png') return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mimetype === 'image/webp') return buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  return false;
}

module.exports = (req, res, next) => receiveFile(req, res, async (err) => {
  if (err) return next(err);
  if (!req.file) return next();
  try {
    const handle = await fs.promises.open(req.file.path, 'r');
    const header = Buffer.alloc(12);
    await handle.read(header, 0, header.length, 0);
    await handle.close();
    if (!isSupportedImage(header, req.file.mimetype)) {
      await fs.promises.unlink(req.file.path);
      const invalidImage = new Error('The uploaded file is not a valid JPEG, PNG, or WebP image');
      invalidImage.status = 400;
      return next(invalidImage);
    }
    return next();
  } catch (readError) {
    return next(readError);
  }
});
