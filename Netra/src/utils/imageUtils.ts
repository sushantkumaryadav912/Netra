/**
 * Normalizes user-input image URLs (including Google Drive share links, Unsplash photo pages,
 * inline Data URIs, local file URIs, and standard web links) into direct image CDN stream URLs.
 */
export function normalizeImageUrl(rawUrl: string | null | undefined): string {
  if (!rawUrl) return '';

  let trimmed = rawUrl.trim();
  if (!trimmed) return '';

  // 1. Inline Data URIs / Local File URIs (Camera roll, Expo ImagePicker)
  if (
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('file://') ||
    trimmed.startsWith('content://') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }

  // 2. Google Drive Links
  // Handles:
  // - https://drive.google.com/file/d/{FILE_ID}/view?usp=sharing
  // - https://drive.google.com/open?id={FILE_ID}
  // - https://drive.google.com/uc?id={FILE_ID}
  if (trimmed.includes('drive.google.com')) {
    let fileId: string | null = null;

    const fileDMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileDMatch && fileDMatch[1]) {
      fileId = fileDMatch[1];
    } else {
      const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
      if (idParamMatch && idParamMatch[1]) {
        fileId = idParamMatch[1];
      }
    }

    if (fileId) {
      // lh3.googleusercontent.com/d/{FILE_ID} is Google's direct image CDN endpoint
      return `https://lh3.googleusercontent.com/d/${fileId}`;
    }
  }

  // 3. Google Photos / Usercontent direct CDN links
  if (trimmed.includes('googleusercontent.com')) {
    return trimmed;
  }

  // 4. Unsplash Photo Page Links
  // Handles: https://unsplash.com/photos/{PHOTO_ID} or https://unsplash.com/photos/{SLUG}
  if (trimmed.includes('unsplash.com/photos/')) {
    const unsplashMatch = trimmed.match(/unsplash\.com\/photos\/([a-zA-Z0-9_-]+)/);
    if (unsplashMatch && unsplashMatch[1]) {
      const photoId = unsplashMatch[1];
      return `https://images.unsplash.com/photo-${photoId}?w=800&auto=format&fit=crop`;
    }
  }

  // 5. Ensure valid protocol for raw web links
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    trimmed = 'https://' + trimmed;
  }

  return trimmed;
}
