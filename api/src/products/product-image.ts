import { BadRequestException } from "@nestjs/common";

export type UploadedImage = {
  originalname: string; // "mesa.jpg"
  mimetype: string; // "image/jpeg"
  size: number; // en bytes
  buffer: Buffer; // el contenido del fichero
};

// A row of product_images, as the API returns it
export type ProductImage = {
  id: string;
  url: string;
  sortOrder: number;
  isPrimary: boolean;
};

// Only JPG, PNG or WEBP, up to 2 MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 2 * 1024 * 1024; // 2 MB in bytes

// Throws a 400 if the file is not a valid image; does nothing if it is fine
export function validateImage(file: UploadedImage): void {
  if (!ALLOWED_TYPES.includes(file.mimetype)) {
    throw new BadRequestException("Solo se admiten imágenes JPG, PNG o WEBP");
  }
  if (file.size > MAX_SIZE) {
    throw new BadRequestException("La imagen no puede pasar de 2 MB");
  }
}
