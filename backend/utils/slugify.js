export const generateSlug = (text) => {
  if (!text) return '';
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and') // Replace & with 'and'
    .replace(/[\s\W-]+/g, '-') // Replace spaces, non-word chars and hyphens with single hyphen
    .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
};

export default generateSlug;
