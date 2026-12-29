export async function uploadImageToImgBB(file) {
  if (!file) {
    throw new Error("Please select an image file.");
  }

  if (!file.type?.startsWith("image/")) {
    throw new Error("Only image files are allowed.");
  }

  const maxBytes = 10 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error("Image size must be 10MB or smaller.");
  }

  const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY;
  if (!apiKey) {
    throw new Error("NEXT_PUBLIC_IMGBB_API_KEY is missing in .env.local.");
  }

  const formData = new FormData();
  formData.append("image", file);

  const res = await fetch(
    `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      body: formData,
    }
  );

  const data = await res.json().catch(() => ({}));

  if (!res.ok || !data?.success || !data?.data?.url) {
    throw new Error(data?.error?.message || "ImageBB upload failed.");
  }

  return {
    url: data.data.display_url || data.data.url,
    deleteUrl: data.data.delete_url,
  };
}

export default uploadImageToImgBB;