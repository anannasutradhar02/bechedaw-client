export function validateListingForm(values = {}) {
  const errors = {};

  const title = String(values.title || "").trim();
  if (title.length < 3) {
    errors.title = "Title must be at least 3 characters.";
  }

  const category = String(values.category || "").trim();
  if (!category) {
    errors.category = "Please select a category.";
  }

  const price = Number(values.price);
  if (!Number.isFinite(price) || price <= 0) {
    errors.price = "Price must be greater than 0.";
  }

  const images = Array.isArray(values.images)
    ? values.images.filter((u) => String(u || "").trim())
    : String(values.image || "").trim()
      ? [String(values.image).trim()]
      : [];

  if (images.length === 0) {
    errors.images = "At least one valid image URL is required.";
  } else {
    const invalidUrl = images.some((url) => {
      try {
        const parsed = new URL(url);
        return !["http:", "https:"].includes(parsed.protocol);
      } catch {
        return true;
      }
    });
    if (invalidUrl) {
      errors.images = "Image URLs must start with http:// or https://.";
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}