import { supabase } from "./supabase";

const bucketName = "delyfood-images";
const maxImageSize = 5 * 1024 * 1024;
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function uploadStoreImage(
  storeId: string,
  folder: "products" | "branding",
  file: File,
  itemId?: string,
) {
  if (!supabase) throw new Error("O Supabase ainda não foi configurado.");
  if (!allowedTypes.has(file.type)) throw new Error("Use uma imagem JPG, PNG ou WEBP.");
  if (file.size > maxImageSize) throw new Error("A imagem deve ter no máximo 5 MB.");

  const extension = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1];
  const path = folder === "products"
    ? `stores/${storeId}/products/${itemId}/${crypto.randomUUID()}.${extension}`
    : `stores/${storeId}/branding/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from(bucketName).upload(path, file, {
    cacheControl: "3600",
    contentType: file.type,
    upsert: false,
  });
  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from(bucketName).getPublicUrl(path);
  return { path, publicUrl: data.publicUrl };
}

export async function removeStoreImage(publicUrl: string | null) {
  if (!supabase || !publicUrl) return;
  const marker = `/storage/v1/object/public/${bucketName}/`;
  const pathStart = publicUrl.indexOf(marker);
  if (pathStart < 0) return;
  const path = decodeURIComponent(publicUrl.slice(pathStart + marker.length));
  const { error } = await supabase.storage.from(bucketName).remove([path]);
  if (error) throw new Error(error.message);
}
