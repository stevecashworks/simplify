import { adminApi } from './api';

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

export type UploadStage = 'validating' | 'signing' | 'uploading' | 'saving' | 'done' | 'error';

export interface UploadProgressState {
  fileName: string;
  resourceType: 'image' | 'video';
  stage: UploadStage;
  label: string;
  percent: number;
  loadedBytes?: number;
  totalBytes?: number;
  error?: string;
}

export interface CloudinaryUploadedAsset {
  url: string;
  publicId: string;
  resourceType: 'image' | 'video';
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  duration?: number;
}

function sanitizeOriginalName(name: string, fallback: string): string {
  const base = name.split(/[/\\]/).pop() || '';
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 120);
  return cleaned || fallback;
}

function detectResourceType(file: File, expected?: 'image' | 'video'): 'image' | 'video' {
  if (ALLOWED_IMAGE_MIMES.has(file.type)) {
    if (expected && expected !== 'image') {
      throw new Error('Please choose a video file (MP4, WebM, or MOV).');
    }
    return 'image';
  }
  if (ALLOWED_VIDEO_MIMES.has(file.type)) {
    if (expected && expected !== 'video') {
      throw new Error('Please choose an image file (JPEG, PNG, or WebP).');
    }
    return 'video';
  }
  if (expected === 'video') {
    throw new Error('Only MP4, WebM, and MOV videos are supported.');
  }
  if (expected === 'image') {
    throw new Error('Only JPEG, PNG, and WebP images are supported.');
  }
  throw new Error('Only JPEG/PNG/WebP images and MP4/WebM/MOV videos are supported.');
}

async function hasValidImageMagicBytes(file: File): Promise<boolean> {
  if (file.size < 12) return false;
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (file.type === 'image/jpeg') {
    return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  }
  if (file.type === 'image/png') {
    return (
      header[0] === 0x89 &&
      header[1] === 0x50 &&
      header[2] === 0x4e &&
      header[3] === 0x47 &&
      header[4] === 0x0d &&
      header[5] === 0x0a &&
      header[6] === 0x1a &&
      header[7] === 0x0a
    );
  }
  if (file.type === 'image/webp') {
    const riff = String.fromCharCode(header[0], header[1], header[2], header[3]);
    const webp = String.fromCharCode(header[8], header[9], header[10], header[11]);
    return riff === 'RIFF' && webp === 'WEBP';
  }
  return false;
}

function uploadFormDataWithProgress(
  uploadUrl: string,
  formData: FormData,
  fileSize: number,
  onByteProgress: (loaded: number, total: number) => void
): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', uploadUrl, true);
    xhr.responseType = 'text';

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onByteProgress(event.loaded, event.total);
      } else if (fileSize > 0) {
        onByteProgress(Math.min(event.loaded, fileSize), fileSize);
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading to Cloudinary. Check your connection and try again.'));
    };

    xhr.onabort = () => {
      reject(new Error('Upload was canceled.'));
    };

    xhr.onload = () => {
      let payload: Record<string, unknown> | null = null;
      try {
        payload = xhr.responseText ? (JSON.parse(xhr.responseText) as Record<string, unknown>) : null;
      } catch {
        payload = null;
      }

      if (xhr.status >= 200 && xhr.status < 300 && payload?.secure_url && payload?.public_id) {
        resolve(payload);
        return;
      }

      const apiErr =
        payload && typeof payload.error === 'object' && payload.error !== null && 'message' in payload.error
          ? String((payload.error as { message?: unknown }).message)
          : '';
      reject(
        new Error(
          apiErr || `Cloudinary upload failed (${xhr.status}). Check your Cloudinary credentials.`
        )
      );
    };

    xhr.send(formData);
  });
}

export async function uploadMediaToCloudinary(
  token: string,
  file: File,
  expectedType?: 'image' | 'video',
  onProgress?: (state: UploadProgressState) => void
): Promise<CloudinaryUploadedAsset> {
  const initialType: 'image' | 'video' =
    expectedType || (file.type.startsWith('video/') ? 'video' : 'image');

  onProgress?.({
    fileName: file.name,
    resourceType: initialType,
    stage: 'validating',
    label: `Validating ${initialType} file...`,
    percent: 3,
    loadedBytes: 0,
    totalBytes: file.size,
  });

  const resourceType = detectResourceType(file, expectedType);

  if (resourceType === 'image') {
    if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
      throw new Error('Image size must be 10 MB or less.');
    }
    if (!(await hasValidImageMagicBytes(file))) {
      throw new Error('Invalid image file content. Upload a valid JPEG, PNG, or WebP image.');
    }
  } else {
    if (file.size <= 0 || file.size > MAX_VIDEO_BYTES) {
      throw new Error('Video size must be 50 MB or less.');
    }
  }

  onProgress?.({
    fileName: file.name,
    resourceType,
    stage: 'signing',
    label: 'Preparing secure Cloudinary upload...',
    percent: 8,
    loadedBytes: 0,
    totalBytes: file.size,
  });

  const sign = await adminApi.signMediaUpload(token, resourceType);

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', sign.apiKey);
  formData.append('timestamp', String(sign.timestamp));
  formData.append('signature', sign.signature);
  formData.append('folder', sign.folder);
  formData.append('public_id', sign.publicId);

  onProgress?.({
    fileName: file.name,
    resourceType,
    stage: 'uploading',
    label: `Uploading ${resourceType} to Cloudinary...`,
    percent: 10,
    loadedBytes: 0,
    totalBytes: file.size,
  });

  const payload = await uploadFormDataWithProgress(
    sign.uploadUrl,
    formData,
    file.size,
    (loaded, total) => {
      const ratio = total > 0 ? Math.min(1, loaded / total) : 0;
      const mappedPercent = Math.round(10 + ratio * 82); // 10% -> 92%
      onProgress?.({
        fileName: file.name,
        resourceType,
        stage: 'uploading',
        label: `Uploading ${resourceType} to Cloudinary...`,
        percent: mappedPercent,
        loadedBytes: loaded,
        totalBytes: total,
      });
    }
  );

  const format = typeof payload.format === 'string' && payload.format ? `.${payload.format}` : '';
  const filename = `${sign.publicId}${format}`;

  return {
    url: String(payload.secure_url),
    publicId: String(payload.public_id),
    resourceType,
    filename,
    originalName: sanitizeOriginalName(file.name, filename),
    mimeType: file.type,
    sizeBytes: typeof payload.bytes === 'number' ? payload.bytes : file.size,
    width: typeof payload.width === 'number' ? Math.round(payload.width) : undefined,
    height: typeof payload.height === 'number' ? Math.round(payload.height) : undefined,
    duration: typeof payload.duration === 'number' ? payload.duration : undefined,
  };
}

export function isVideoAsset(asset: { resourceType?: 'image' | 'video'; mimeType?: string; url?: string }): boolean {
  if (asset.resourceType === 'video') return true;
  if (asset.mimeType?.startsWith('video/')) return true;
  if (asset.url && /\.(mp4|webm|mov)(\?|$)/i.test(asset.url)) return true;
  return false;
}
