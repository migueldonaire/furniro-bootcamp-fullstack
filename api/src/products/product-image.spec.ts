import { BadRequestException, InternalServerErrorException } from "@nestjs/common";
import { uploadImage, validateImage, type UploadedImage } from "./product-image";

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

describe("uploadImage", () => {
  const ASGAARD_ID = "d0000000-0000-4000-8000-000000000006";
  // Un fetch falso: no llama a Supabase de verdad, solo recuerda con qué le llaman
  const fetchMock = jest.fn();
  const originalFetch = global.fetch;
  const originalEnv = { url: process.env.SUPABASE_URL, key: process.env.SUPABASE_KEY };

  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
    process.env.SUPABASE_URL = "https://test.supabase.co";
    process.env.SUPABASE_KEY = "test-key";
  });

  // Deja fetch y el .env como estaban, para no afectar a otros tests
  afterAll(() => {
    global.fetch = originalFetch;
    if (originalEnv.url === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = originalEnv.url;
    if (originalEnv.key === undefined) delete process.env.SUPABASE_KEY;
    else process.env.SUPABASE_KEY = originalEnv.key;
  });

  it("Scenario: upload the first image, the file goes to the products bucket", async () => {
    // Dado: Supabase guarda el fichero sin problemas
    fetchMock.mockResolvedValue({ ok: true });
    const file = image({ buffer: Buffer.from("foto") });

    // Cuando: Luis sube "mesa.jpg" a la «Mesa Asgaard»
    const url = await uploadImage(ASGAARD_ID, file);

    // Entonces: se envía el fichero al bucket "products", dentro de la carpeta del producto...
    const [uploadUrl, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(uploadUrl).toMatch(
      new RegExp(`^https://test.supabase.co/storage/v1/object/products/${ASGAARD_ID}/.+\\.jpg$`),
    );
    expect(options.method).toBe("POST");
    expect(options.headers).toEqual({ apikey: "test-key", "Content-Type": "image/jpeg" });
    expect(options.body).toEqual(new Uint8Array(file.buffer));

    // ...y devuelve su URL pública (la que se guarda en product_images)
    expect(url).toBe(uploadUrl.replace("/object/products/", "/object/public/products/"));
  });

  it("gives each file a different name, so two «mesa.jpg» do not overwrite each other", async () => {
    // Dado: Supabase guarda los ficheros
    fetchMock.mockResolvedValue({ ok: true });

    // Cuando: Luis sube dos veces "mesa.jpg"
    const first = await uploadImage(ASGAARD_ID, image());
    const second = await uploadImage(ASGAARD_ID, image());

    // Entonces: las dos URLs son distintas
    expect(first).not.toBe(second);
  });

  it("throws a 500 when Supabase does not save the file", async () => {
    // Dado: Supabase responde con un error
    fetchMock.mockResolvedValue({ ok: false });

    // Cuando / Entonces: lanza un error para que no se guarde una URL que no existe
    await expect(uploadImage(ASGAARD_ID, image())).rejects.toThrow(InternalServerErrorException);
  });

  it("throws when SUPABASE_URL or SUPABASE_KEY are missing in .env", async () => {
    // Dado: falta la clave en el .env
    delete process.env.SUPABASE_KEY;

    // Cuando / Entonces: avisa de qué falta y no llama a Supabase
    await expect(uploadImage(ASGAARD_ID, image())).rejects.toThrow("SUPABASE_KEY");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
