import { BadRequestException } from "@nestjs/common";
import { validateImage, type UploadedImage } from "./product-image";

// Un fichero de prueba: cada test cambia solo lo que necesita
const image = (changes: Partial<UploadedImage> = {}): UploadedImage => ({
  originalname: "mesa.jpg",
  mimetype: "image/jpeg",
  size: 500 * 1024, // 500 KB
  buffer: Buffer.from(""),
  ...changes,
});

describe("validateImage", () => {
  it("accepts a JPG of 500 KB", () => {
    // Dado / Cuando: Luis sube "mesa.jpg" de 500 KB
    // Entonces: no lanza ningún error
    expect(() => validateImage(image())).not.toThrow();
  });

  it("Scenario: a file that is not an image", () => {
    // Dado / Cuando: Luis sube "precios.pdf" (mimetype "application/pdf")
    // Entonces: lanza un 400 con «Solo se admiten imágenes JPG, PNG o WEBP»
    const pdf = image({ originalname: "precios.pdf", mimetype: "application/pdf" });
    expect(() => validateImage(pdf)).toThrow(
      new BadRequestException("Solo se admiten imágenes JPG, PNG o WEBP"),
    );
  });

  it("Scenario: an image that is too big", () => {
    // Dado / Cuando: Luis sube una imagen de 5 MB
    // Entonces: lanza un 400 con «La imagen no puede pasar de 2 MB»
    const bigImage = image({ size: 5 * 1024 * 1024 });
    expect(() => validateImage(bigImage)).toThrow(
      new BadRequestException("La imagen no puede pasar de 2 MB"),
    );
  });
});
