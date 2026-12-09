const RegistrationForm = require('../models/RegistrationForm');
const AppError = require('../utils/AppError');
const { createDefaultRegistrationFormFields } = require('../utils/defaultTemplates');

const VALID_FIELD_TYPES = [
  'short_text',
  'long_text',
  'email',
  'phone',
  'number',
  'dropdown',
  'radio',
  'checkbox',
  'date',
];

const getRegistrationForm = async (req, res, next) => {
  try {
    let form = await RegistrationForm.findOne({ eventId: req.event._id });
    if (!form) {
      form = await RegistrationForm.create({
        eventId: req.event._id,
        organizationId: req.user.organizationId,
        fields: createDefaultRegistrationFormFields(),
      });
    }

    res.json({
      success: true,
      registrationForm: form,
    });
  } catch (error) {
    next(error);
  }
};

const updateRegistrationForm = async (req, res, next) => {
  try {
    const { fields } = req.body;
    if (!Array.isArray(fields) || fields.length === 0) {
      return next(new AppError('Registration form must contain at least one field.', 400));
    }

    const seenNames = new Set();
    const normalizedFields = [];

    for (let i = 0; i < fields.length; i += 1) {
      const f = fields[i];
      if (!f.label || !String(f.label).trim()) {
        return next(new AppError(`Field #${i + 1} must have a label.`, 400));
      }
      if (!VALID_FIELD_TYPES.includes(f.type)) {
        return next(new AppError(`Unsupported field type "${f.type}" for "${f.label}".`, 400));
      }

      const rawName = (f.name || f.label)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '');
      let uniqueName = rawName || `field_${i + 1}`;
      while (seenNames.has(uniqueName)) {
        uniqueName = `${uniqueName}_${i + 1}`;
      }
      seenNames.add(uniqueName);

      const requiresOptions = ['dropdown', 'radio', 'checkbox'].includes(f.type);
      const cleanOptions = Array.isArray(f.options)
        ? f.options.map((opt) => String(opt).trim()).filter(Boolean)
        : [];

      if (requiresOptions && cleanOptions.length === 0) {
        return next(
          new AppError(`Field "${f.label}" (${f.type}) must have at least one option.`, 400)
        );
      }

      normalizedFields.push({
        id: f.id || `fld_${uniqueName}_${i}`,
        name: uniqueName,
        label: String(f.label).trim(),
        type: f.type,
        required: Boolean(f.required),
        placeholder: f.placeholder ? String(f.placeholder).trim() : '',
        helpText: f.helpText ? String(f.helpText).trim() : '',
        options: requiresOptions ? cleanOptions : [],
        isSystemCore: Boolean(f.isSystemCore),
      });
    }

    const hasEmailField = normalizedFields.some((f) => f.type === 'email');
    if (!hasEmailField) {
      return next(
        new AppError(
          'The registration form must include at least one Email field to send ticket confirmations.',
          400
        )
      );
    }

    let form = await RegistrationForm.findOne({ eventId: req.event._id });
    if (!form) {
      form = new RegistrationForm({
        eventId: req.event._id,
        organizationId: req.user.organizationId,
        fields: normalizedFields,
      });
    } else {
      form.fields = normalizedFields;
    }

    await form.save();

    res.json({
      success: true,
      message: 'Registration form saved successfully.',
      registrationForm: form,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRegistrationForm,
  updateRegistrationForm,
};
