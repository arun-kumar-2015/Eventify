const AppError = require('../utils/AppError');
const { uploadImage } = require('../services/uploadService');

const uploadSingleImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return next(new AppError('Please select an image file to upload.', 400));
    }
    const folder = req.body.folder || 'eventify/general';
    const result = await uploadImage(req.file, folder);

    res.status(201).json({
      success: true,
      message: 'Image uploaded successfully.',
      url: result.url,
      provider: result.provider,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { uploadSingleImage };
