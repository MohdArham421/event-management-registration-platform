const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;

function isEmptyValue(val) {
  if (val === undefined || val === null) return true;
  if (Array.isArray(val)) return val.length === 0;
  return String(val).trim() === '';
}

export function validateDynamicFormSubmission(formFields = [], submittedValues = {}) {
  const errors = {};
  const normalizedResponses = [];

  for (const field of formFields) {
    const rawValue = submittedValues[field.id];
    const empty = isEmptyValue(rawValue);

    if (field.required && empty) {
      errors[field.id] = `${field.label} is required.`;
      continue;
    }

    if (empty) {
      normalizedResponses.push({
        fieldId: field.id,
        label: field.label,
        type: field.type,
        value: field.type === 'checkbox' ? [] : '',
      });
      continue;
    }

    const rules = field.validation || {};

    switch (field.type) {
      case 'email': {
        const str = String(rawValue).trim();
        if (!EMAIL_REGEX.test(str)) {
          errors[field.id] = `Please enter a valid email address for ${field.label}.`;
        }
        normalizedResponses.push({ fieldId: field.id, label: field.label, type: field.type, value: str.toLowerCase() });
        break;
      }

      case 'phone': {
        const str = String(rawValue).trim();
        if (!PHONE_REGEX.test(str)) {
          errors[field.id] = `Please enter a valid phone number for ${field.label}.`;
        }
        normalizedResponses.push({ fieldId: field.id, label: field.label, type: field.type, value: str });
        break;
      }

      case 'number': {
        const num = Number(rawValue);
        if (Number.isNaN(num)) {
          errors[field.id] = `${field.label} must be a valid number.`;
        } else {
          if (typeof rules.min === 'number' && num < rules.min) {
            errors[field.id] = `${field.label} must be at least ${rules.min}.`;
          }
          if (typeof rules.max === 'number' && num > rules.max) {
            errors[field.id] = `${field.label} must be at most ${rules.max}.`;
          }
        }
        normalizedResponses.push({ fieldId: field.id, label: field.label, type: field.type, value: num });
        break;
      }

      case 'short_text':
      case 'long_text': {
        const str = String(rawValue).trim();
        if (typeof rules.minLength === 'number' && str.length < rules.minLength) {
          errors[field.id] = `${field.label} must be at least ${rules.minLength} characters.`;
        }
        if (typeof rules.maxLength === 'number' && str.length > rules.maxLength) {
          errors[field.id] = `${field.label} must be at most ${rules.maxLength} characters.`;
        }
        normalizedResponses.push({ fieldId: field.id, label: field.label, type: field.type, value: str });
        break;
      }

      case 'dropdown':
      case 'radio': {
        const str = String(rawValue).trim();
        if (field.options?.length && !field.options.includes(str)) {
          errors[field.id] = `Invalid option selected for ${field.label}.`;
        }
        normalizedResponses.push({ fieldId: field.id, label: field.label, type: field.type, value: str });
        break;
      }

      case 'checkbox': {
        const selections = Array.isArray(rawValue) ? rawValue.map(String) : [String(rawValue)];
        if (field.options?.length && selections.some((item) => !field.options.includes(item))) {
          errors[field.id] = `Invalid option selected for ${field.label}.`;
        }
        normalizedResponses.push({ fieldId: field.id, label: field.label, type: field.type, value: selections });
        break;
      }

      case 'date': {
        const str = String(rawValue).trim();
        if (Number.isNaN(Date.parse(str))) {
          errors[field.id] = `Please enter a valid date for ${field.label}.`;
        }
        normalizedResponses.push({ fieldId: field.id, label: field.label, type: field.type, value: str });
        break;
      }

      case 'file': {
        const str = String(rawValue).trim();
        normalizedResponses.push({ fieldId: field.id, label: field.label, type: field.type, value: str });
        break;
      }

      default: {
        normalizedResponses.push({
          fieldId: field.id,
          label: field.label,
          type: field.type,
          value: String(rawValue).trim(),
        });
      }
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    normalizedResponses,
  };
}

