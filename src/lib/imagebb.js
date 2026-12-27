const IMGBB_API_KEY = process.env.NEXT_PUBLIC_IMGBB_API_KEY;

export async function uploadImageToImgBB(file) {
  if (!file) {
    throw new Error("Please select an image file.");
  }

  if (!IMGBB_API_KEY) {
    throw new Error("NEXT_PUBLIC_IMGBB_API_KEY is missing in .env.local.");
  }

  const formData = new FormData();
  formData.append("image", file);

  const res = await fetch(
    `https://api.imgbb.com/1/upload?key=${encodeURIComponent(IMGBB_API_KEY)}`,
    {
      method: "POST",
      body: formData,
    }
  );

  const data = await res.json();

  if (!res.ok || !data?.success) {
    throw new Error(data?.error?.message || "ImageBB upload failed.");
  }

  return {
    url: data.data.display_url || data.data.url,
    deleteUrl: data.data.delete_url,
  };
}