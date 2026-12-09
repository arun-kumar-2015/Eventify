const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;

const isEmptyValue = (val) => {
  if (val === undefined || val === null) return true;
  if (typeof val === 'string') return val.trim().length === 0;
  if (Array.isArray(val)) return val.length === 0;
  return false;
};

const validateDynamicSubmission = (fields = [], rawResponses = {}) => {
  const errors = {};
  const sanitizedResponses = {};
  const submittedFields = [];

  let participantName = '';
  let participantEmail = '';
  let participantPhone = '';

  for (const field of fields) {
    const key = field.name || field.id;
    let value = rawResponses[key] !== undefined ? rawResponses[key] : rawResponses[field.id];

    if (typeof value === 'string') {
      value = value.trim();
    }

    if (field.required && isEmptyValue(value)) {
      errors[key] = `${field.label} is required.`;
      continue;
    }

    if (!isEmptyValue(value)) {
      switch (field.type) {
        case 'email': {
          const emailVal = String(value).toLowerCase();
          if (!EMAIL_REGEX.test(emailVal)) {
            errors[key] = `Please enter a valid email address for ${field.label}.`;
          } else {
            value = emailVal;
          }
          break;
        }
        case 'phone': {
          if (!PHONE_REGEX.test(String(value))) {
            errors[key] = `Please enter a valid phone number for ${field.label}.`;
          }
          break;
        }
        case 'number': {
          const num = Number(value);
          if (Number.isNaN(num)) {
            errors[key] = `${field.label} must be a valid number.`;
          } else {
            value = num;
          }
          break;
        }
        case 'date': {
          const parsed = new Date(value);
          if (Number.isNaN(parsed.getTime())) {
            errors[key] = `${field.label} must be a valid date.`;
          }
          break;
        }
        case 'dropdown':
        case 'radio': {
          if (Array.isArray(field.options) && field.options.length > 0) {
            if (!field.options.includes(String(value))) {
              errors[key] = `Invalid option selected for ${field.label}.`;
            }
          }
          break;
        }
        case 'checkbox': {
          const arr = Array.isArray(value) ? value : [value];
          if (Array.isArray(field.options) && field.options.length > 0) {
            const invalid = arr.filter((item) => !field.options.includes(String(item)));
            if (invalid.length > 0) {
              errors[key] = `Invalid checkbox option(s) selected for ${field.label}.`;
            }
          }
          value = arr;
          break;
        }
        default:
          value = String(value);
      }
    } else {
      value = field.type === 'checkbox' ? [] : '';
    }

    sanitizedResponses[key] = value;
    submittedFields.push({
      fieldId: field.id,
      name: key,
      label: field.label,
      type: field.type,
      value,
    });

    const lowerLabel = (field.label || '').toLowerCase();
    const lowerName = (key || '').toLowerCase();

    if (!participantEmail && (field.type === 'email' || lowerName.includes('email'))) {
      participantEmail = String(value).toLowerCase();
    }
    if (
      !participantName &&
      (lowerName === 'full_name' ||
        lowerName === 'name' ||
        lowerLabel.includes('full name') ||
        lowerLabel === 'name')
    ) {
      participantName = String(value);
    }
    if (!participantPhone && (field.type === 'phone' || lowerName.includes('phone'))) {
      participantPhone = String(value);
    }
  }

  // Fallback extraction if organization renamed core fields
  if (!participantName) {
    const firstText = submittedFields.find(
      (f) => f.type === 'short_text' && typeof f.value === 'string' && f.value.length > 0
    );
    participantName = firstText ? firstText.value : 'Participant';
  }
  if (!participantEmail) {
    // Allow explicit fallback field if form didn't have an email typed field
    const fallbackEmail = rawResponses.email || rawResponses.participantEmail || '';
    if (fallbackEmail && EMAIL_REGEX.test(String(fallbackEmail).trim())) {
      participantEmail = String(fallbackEmail).trim().toLowerCase();
    } else {
      errors.email = 'A valid email address is required for registration confirmation.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitizedResponses,
    submittedFields,
    participantName,
    participantEmail,
    participantPhone,
  };
};

module.exports = {
  EMAIL_REGEX,
  PHONE_REGEX,
  validateDynamicSubmission,
};
