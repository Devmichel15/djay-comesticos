import { ID } from "appwrite";
import {
  storage,
  APPWRITE_BUCKET_ID,
  APPWRITE_PROJECT_ID,
  APPWRITE_ENDPOINT,
} from "./config";

export const ALLOWED_IMAGE_EXTENSIONS = [
  "png",
  "jpg",
  "jpeg",
  "webp",
  "gif",
  "avif",
  "svg",
  "heic",
  "heif",
  "bmp",
  "tif",
  "tiff",
  "jfif",
];

const MIME_TO_EXTENSION = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "image/svg+xml": "svg",
  "image/heic": "heic",
  "image/heif": "heif",
  "image/bmp": "bmp",
  "image/tiff": "tiff",
};

/**
 * Normaliza o nome do ficheiro para garantir uma extensão suportada em minúsculas.
 * Corrige casos como ".PNG", ".jfif" ou ficheiros sem extensão.
 */
const normalizeImageFile = (file) => {
  const originalName = file.name || "";
  const dotIndex = originalName.lastIndexOf(".");
  const hasExtension = dotIndex > -1 && dotIndex < originalName.length - 1;

  let extension = hasExtension
    ? originalName.slice(dotIndex + 1).toLowerCase()
    : "";

  if (!extension) {
    extension = MIME_TO_EXTENSION[file.type?.toLowerCase()] || "";
  }

  if (!extension || !ALLOWED_IMAGE_EXTENSIONS.includes(extension)) {
    throw new Error(
      `Formato de imagem não suportado${
        extension ? ` (.${extension})` : ""
      }. Formatos aceites: ${ALLOWED_IMAGE_EXTENSIONS.join(", ")}.`,
    );
  }

  const baseName = hasExtension
    ? originalName.slice(0, dotIndex)
    : originalName || "imagem";
  const normalizedName = `${baseName}.${extension}`;

  if (normalizedName === originalName) return file;

  return new File([file], normalizedName, {
    type: file.type || `image/${extension}`,
    lastModified: file.lastModified,
  });
};

/**
 * Upload de imagem para o Appwrite Storage (Bucket: produtos)
 */
export const uploadProductImage = async (file) => {
  try {
    if (!file) throw new Error("Arquivo inválido");

    const normalizedFile = normalizeImageFile(file);

    // Bucket ID: 698e0c34002249a22585
    const response = await storage.createFile(
      APPWRITE_BUCKET_ID,
      ID.unique(),
      normalizedFile,
    );

    const fileId = response.$id;

    // Construct simplified public URL manually to verify avoiding mode=admin
    // Format: https://cloud.appwrite.io/v1/storage/buckets/[BUCKET_ID]/files/[FILE_ID]/view?project=[PROJECT_ID]
    // We remove mode=admin if it was being added by SDK
    const publicUrl = `${APPWRITE_ENDPOINT}/storage/buckets/${APPWRITE_BUCKET_ID}/files/${fileId}/view?project=${APPWRITE_PROJECT_ID}`;

    return {
      fileId: fileId,
      url: publicUrl,
    };
  } catch (error) {
    console.error("❌ Appwrite Upload Error:", error);
    throw new Error(`Erro no upload Appwrite: ${error.message}`);
  }
};

export const deleteProductImage = async (fileId) => {
  try {
    await storage.deleteFile(APPWRITE_BUCKET_ID, fileId);
    return true;
  } catch (error) {
    console.error("❌ Appwrite Delete Error:", error);
    return false;
  }
};

export const getProductImageUrl = (fileId) => {
  if (!fileId) return "";
  // Manually construct mostly to be safe
  return `${APPWRITE_ENDPOINT}/storage/buckets/${APPWRITE_BUCKET_ID}/files/${fileId}/view?project=${APPWRITE_PROJECT_ID}`;
};
