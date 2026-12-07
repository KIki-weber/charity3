const isFile = (value) => typeof File !== 'undefined' && value instanceof File;

export const hasFileSelection = (values) => Object.values(values || {}).some((value) => (
  isFile(value) || (Array.isArray(value) && value.some(isFile))
));

export const toMultipartFormData = (values) => {
  const formData = new FormData();

  Object.entries(values || {}).forEach(([key, value]) => {
    if (value === null || value === undefined || (value === '' && key !== 'phone')) {
      return;
    }

    if (Array.isArray(value)) {
      if (value.length === 0) {
        formData.append(key, '[]');
        return;
      }

      value.forEach((entry) => {
        if (entry === null || entry === undefined || entry === '') {
          return;
        }

        if (isFile(entry)) {
          formData.append(key, entry);
          return;
        }

        formData.append(key, typeof entry === 'object' ? JSON.stringify(entry) : String(entry));
      });
      return;
    }

    if (isFile(value)) {
      formData.append(key, value);
      return;
    }

    formData.append(key, value);
  });

  return formData;
};
