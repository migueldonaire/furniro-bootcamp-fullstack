import { BadRequestException, InternalServerErrorException } from "@nestjs/common";
import { randomUUID } from "node:crypto";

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

// File extension of each allowed type, to name the file in Supabase
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// Uploads the file to Supabase Storage (bucket "products") and returns its public URL.
// The key is only in the API .env, never in the frontend.
export async function uploadImage(productId: string, file: UploadedImage): Promise<string> {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_KEY;
  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "SUPABASE_URL or SUPABASE_KEY is not defined. Add them to .env (see .env.example)",
    );
  }

  // A unique name, so two "mesa.jpg" do not overwrite each other
  const path = `products/${productId}/${randomUUID()}.${EXTENSIONS[file.mimetype]}`;

  const response = await fetch(`${supabaseUrl}/storage/v1/object/${path}`, {
    method: "POST",
    headers: { apikey: supabaseKey, "Content-Type": file.mimetype },
    body: new Uint8Array(file.buffer), // the bytes of the file, in the type fetch accepts
  });
  if (!response.ok) {
    throw new InternalServerErrorException("No se ha podido subir la imagen");
  }

  return `${supabaseUrl}/storage/v1/object/public/${path}`;
}
