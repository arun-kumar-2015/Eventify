const LandingPage = require('../models/LandingPage');
const AppError = require('../utils/AppError');
const { createDefaultLandingPageData } = require('../utils/defaultTemplates');

const VALID_SECTION_TYPES = [
  'hero',
  'about',
  'highlights',
  'schedule',
  'speakers',
  'sponsors',
  'venue',
  'faq',
  'contact',
  'registration',
];

const getLandingPage = async (req, res, next) => {
  try {
    let landingPage = await LandingPage.findOne({ eventId: req.event._id });
    if (!landingPage) {
      const defaults = createDefaultLandingPageData(req.event, req.organization);
      landingPage = await LandingPage.create({
        eventId: req.event._id,
        organizationId: req.user.organizationId,
        ...defaults,
      });
    }

    res.json({
      success: true,
      landingPage,
    });
  } catch (error) {
    next(error);
  }
};

const updateLandingPage = async (req, res, next) => {
  try {
    const { templateName, theme, galleryImages, sections } = req.body;

    if (sections !== undefined) {
      if (!Array.isArray(sections)) {
        return next(new AppError('Sections must be an array.', 400));
      }
      for (const sec of sections) {
        if (!sec.id || !sec.type || !VALID_SECTION_TYPES.includes(sec.type)) {
          return next(
            new AppError(`Invalid section configuration for type "${sec.type}".`, 400)
          );
        }
      }
    }

    let landingPage = await LandingPage.findOne({ eventId: req.event._id });
    if (!landingPage) {
      const defaults = createDefaultLandingPageData(req.event, req.organization);
      landingPage = new LandingPage({
        eventId: req.event._id,
        organizationId: req.user.organizationId,
        ...defaults,
      });
    }

    if (templateName) landingPage.templateName = templateName;
    if (theme) landingPage.theme = { ...landingPage.theme.toObject(), ...theme };
    if (Array.isArray(galleryImages)) landingPage.galleryImages = galleryImages;
    if (Array.isArray(sections)) landingPage.sections = sections;

    await landingPage.save();

    res.json({
      success: true,
      message: 'Landing page saved successfully.',
      landingPage,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getLandingPage,
  updateLandingPage,
};
