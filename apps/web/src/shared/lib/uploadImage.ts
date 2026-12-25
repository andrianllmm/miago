import type { ImageUpload } from '@repo/api';

/** Uploads straight to storage. Uses XMLHttpRequest because fetch cannot report upload progress. */
export function uploadImage(
  { url, fields }: ImageUpload,
  file: File,
  onProgress: (percent: number) => void,
): Promise<void> {
  const formData = new FormData();

  for (const [name, value] of Object.entries(fields)) {
    formData.append(name, value);
  }

  // Storage ignores any fields that come after the file.
  formData.append('file', file);

  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    const fail = () => reject(new Error('Image upload failed. Please try again.'));

    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    request.onload = () => (request.status >= 200 && request.status < 300 ? resolve() : fail());
    request.onerror = fail;

    request.open('POST', url);
    request.send(formData);
  });
}
