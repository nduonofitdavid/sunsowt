import { api } from "./api";

export interface EventGalleryImage {
  id: string;
  imagePath: string;
  file?: File;
  preview?: string;
}

export async function uploadEventGallery(images: EventGalleryImage[], onUploaded: (id: string, imagePath: string) => void, onProgress: (message: string) => void) {
  const paths: string[] = [];
  const pending = images.filter((image) => image.file && !image.imagePath).length;
  let uploaded = 0;
  for (const image of images) {
    let imagePath = image.imagePath;
    if (image.file && !imagePath) {
      onProgress(`Uploading photo ${uploaded + 1} of ${pending}…`);
      const body = new FormData();
      body.set("image", image.file);
      const result = await api<{ image_path: string }>("/admin/events/upload-image", { method: "POST", body });
      imagePath = result.image_path;
      onUploaded(image.id, imagePath);
      uploaded += 1;
    }
    paths.push(imagePath);
  }
  return paths;
}
