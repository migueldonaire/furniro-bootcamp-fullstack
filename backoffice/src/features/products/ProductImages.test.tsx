import { vi, describe, it, expect, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  useDeleteProductImageMutation,
  useGetProductImagesQuery,
  useSetPrimaryProductImageMutation,
  useUploadProductImageMutation,
} from "./productsApi";
import { ProductImages } from "./ProductImages";
import { renderWithProviders } from "../../test/renderWithProviders";

// Usa el productsApi real y solo cambia los hooks de las imágenes por unos falsos
vi.mock("./productsApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./productsApi")>()),
  useGetProductImagesQuery: vi.fn(),
  useUploadProductImageMutation: vi.fn(),
  useSetPrimaryProductImageMutation: vi.fn(),
  useDeleteProductImageMutation: vi.fn(),
}));

// La «Mesa Asgaard» (sin imágenes en los tests) y la «Silla Nora» (con 3)
const ASGAARD_ID = "d0000000-0000-4000-8000-000000000006";
const NORA_ID = "d0000000-0000-4000-8000-000000000001";
const noraImages = [
  { id: "img-1", url: "https://example.com/nora-1.jpg", sortOrder: 0, isPrimary: true },
  { id: "img-2", url: "https://example.com/nora-2.jpg", sortOrder: 1, isPrimary: false },
  { id: "img-3", url: "https://example.com/nora-3.jpg", sortOrder: 2, isPrimary: false },
];

// Las funciones que envían el POST, el PATCH y el DELETE: devuelven { unwrap } como las de RTK Query
const uploadImage = vi.fn();
const setPrimaryImage = vi.fn();
const deleteImage = vi.fn();

// La API devuelve las imágenes que le digamos
function givenImages(images: typeof noraImages) {
  vi.mocked(useGetProductImagesQuery).mockReturnValue({ data: images } as never);
}

// La API responde 400 con este mensaje (RTK Query lo da como { status, data })
function apiAnswers400(message: string) {
  uploadImage.mockReturnValue({
    unwrap: () => Promise.reject({ status: 400, data: { statusCode: 400, message } }),
  });
}

describe("ProductImages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    uploadImage.mockReturnValue({ unwrap: () => Promise.resolve() });
    setPrimaryImage.mockReturnValue({ unwrap: () => Promise.resolve() });
    deleteImage.mockReturnValue({ unwrap: () => Promise.resolve() });
    vi.mocked(useUploadProductImageMutation).mockReturnValue([uploadImage] as never);
    vi.mocked(useSetPrimaryProductImageMutation).mockReturnValue([setPrimaryImage] as never);
    vi.mocked(useDeleteProductImageMutation).mockReturnValue([deleteImage] as never);
  });

  it("Scenario: upload the first image", async () => {
    // Dado: la «Mesa Asgaard» no tiene imágenes
    givenImages([]);
    const user = userEvent.setup();
    renderWithProviders(<ProductImages productId={ASGAARD_ID} />);
    expect(screen.getByText("Este producto no tiene imágenes.")).toBeInTheDocument();

    // Cuando: Luis sube "mesa.jpg"
    const file = new File(["foto"], "mesa.jpg", { type: "image/jpeg" });
    await user.upload(screen.getByLabelText("Subir imagen"), file);

    // Entonces: se envía el fichero a la API de la «Mesa Asgaard»
    // (la API la guarda como principal y la lista se recarga sola)
    expect(uploadImage).toHaveBeenCalledWith({ productId: ASGAARD_ID, file });
  });

  it("Scenario: change the primary image", async () => {
    // Dado: la «Silla Nora» tiene 3 imágenes y la principal es la 1.ª
    givenImages(noraImages);
    const user = userEvent.setup();
    renderWithProviders(<ProductImages productId={NORA_ID} />);
    expect(screen.getAllByRole("img")).toHaveLength(3);
    expect(screen.getByText("Principal")).toBeInTheDocument();

    // Cuando: Luis marca la tercera como principal
    await user.click(screen.getByRole("button", { name: "Marcar la imagen 3 como principal" }));

    // Entonces: se envía el PATCH de la 3.ª imagen de la «Silla Nora»
    expect(setPrimaryImage).toHaveBeenCalledWith({ productId: NORA_ID, imageId: "img-3" });
  });

  it("Scenario: a file that is not an image", async () => {
    // Dado: la API rechaza los PDF
    givenImages([]);
    apiAnswers400("Solo se admiten imágenes JPG, PNG o WEBP");
    // applyAccept: false → deja elegir un PDF aunque el input pida imágenes (como hace «Todos los archivos»)
    const user = userEvent.setup({ applyAccept: false });
    renderWithProviders(<ProductImages productId={ASGAARD_ID} />);

    // Cuando: Luis sube "precios.pdf"
    const pdf = new File(["precios"], "precios.pdf", { type: "application/pdf" });
    await user.upload(screen.getByLabelText("Subir imagen"), pdf);

    // Entonces: ve el mensaje
    expect(await screen.findByText("Solo se admiten imágenes JPG, PNG o WEBP")).toBeInTheDocument();
  });

  it("Scenario: an image that is too big", async () => {
    // Dado: la API rechaza las imágenes de más de 2 MB
    givenImages([]);
    apiAnswers400("La imagen no puede pasar de 2 MB");
    const user = userEvent.setup();
    renderWithProviders(<ProductImages productId={ASGAARD_ID} />);

    // Cuando: Luis sube una imagen de 5 MB
    const bigImage = new File([new Uint8Array(5 * 1024 * 1024)], "grande.jpg", {
      type: "image/jpeg",
    });
    await user.upload(screen.getByLabelText("Subir imagen"), bigImage);

    // Entonces: ve el mensaje
    expect(await screen.findByText("La imagen no puede pasar de 2 MB")).toBeInTheDocument();
  });

  it("Scenario: delete an image", async () => {
    // Dado: la «Silla Nora» tiene 3 imágenes
    givenImages(noraImages);
    const user = userEvent.setup();
    renderWithProviders(<ProductImages productId={NORA_ID} />);

    // Cuando: Luis borra la segunda
    await user.click(screen.getByRole("button", { name: "Borrar la imagen 2" }));

    // Entonces: se envía el DELETE de esa imagen de la «Silla Nora»
    // (la API la borra y la lista se recarga sola con 2)
    expect(deleteImage).toHaveBeenCalledWith({ productId: NORA_ID, imageId: "img-2" });
  });
});
