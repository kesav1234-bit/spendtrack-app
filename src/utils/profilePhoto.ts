export const PROFILE_PHOTO_MAX_DATA_URL_LENGTH = 700_000;

const MAX_SOURCE_FILE_SIZE = 15 * 1024 * 1024;
const SUPPORTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export interface ProfilePhotoCrop {
  zoom: number;
  x: number;
  y: number;
}

export interface ProfilePhotoSourceCrop {
  x: number;
  y: number;
  size: number;
}

export function getProfilePhotoSourceCrop(
  imageWidth: number,
  imageHeight: number,
  crop: ProfilePhotoCrop
): ProfilePhotoSourceCrop {
  if (imageWidth <= 0 || imageHeight <= 0) {
    throw new Error('The selected image has invalid dimensions.');
  }

  const zoom = Math.min(3, Math.max(1, crop.zoom));
  const size = Math.min(imageWidth, imageHeight) / zoom;
  return {
    x: (imageWidth - size) * Math.min(1, Math.max(0, crop.x)),
    y: (imageHeight - size) * Math.min(1, Math.max(0, crop.y)),
    size,
  };
}

export function validateProfilePhotoFile(file: File): void {
  if (!SUPPORTED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Choose a JPG, PNG, or WebP image.');
  }
  if (file.size === 0 || file.size > MAX_SOURCE_FILE_SIZE) {
    throw new Error('Choose an image smaller than 15 MB.');
  }
}

export async function createProfilePhotoDataUrl(
  file: File,
  crop: ProfilePhotoCrop
): Promise<string> {
  validateProfilePhotoFile(file);

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('Could not read that image. Choose a JPG, PNG, or WebP file.');
  }

  try {
    if (!bitmap.width || !bitmap.height) {
      throw new Error('The selected image has invalid dimensions.');
    }

    const sourceCrop = getProfilePhotoSourceCrop(bitmap.width, bitmap.height, crop);
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Your browser could not prepare the profile photo.');

    for (const dimension of [512, 384, 256]) {
      const outputSize = Math.min(dimension, Math.max(1, Math.round(sourceCrop.size)));
      canvas.width = outputSize;
      canvas.height = outputSize;
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, outputSize, outputSize);
      context.drawImage(
        bitmap,
        sourceCrop.x,
        sourceCrop.y,
        sourceCrop.size,
        sourceCrop.size,
        0,
        0,
        outputSize,
        outputSize
      );

      for (const quality of [0.82, 0.72, 0.62, 0.5]) {
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length <= PROFILE_PHOTO_MAX_DATA_URL_LENGTH) return dataUrl;
      }
    }

    throw new Error('That image could not be compressed enough. Choose a smaller image.');
  } finally {
    bitmap.close();
  }
}
