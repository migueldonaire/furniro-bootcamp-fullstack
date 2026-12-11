import { useState, type ChangeEvent } from "react";
import {
  useDeleteProductImageMutation,
  useGetProductImagesQuery,
  useSetPrimaryProductImageMutation,
  useUploadProductImageMutation,
} from "./productsApi";
import styles from "./ProductImages.module.css";

// The API explains a 400 in Spanish («Solo se admiten imágenes JPG, PNG o WEBP», «...2 MB»):
// that text is shown as it is. Any other error gets a general message
function getImageErrorMessage(err: unknown): string {
  if (
    typeof err === "object" &&
    err !== null &&
    "status" in err &&
    err.status === 400 &&
    "data" in err &&
    typeof err.data === "object" &&
    err.data !== null &&
    "message" in err.data &&
    typeof err.data.message === "string"
  ) {
    return err.data.message;
  }
  return "No se ha podido guardar el cambio de la imagen.";
}

type ProductImagesProps = { productId: string };

// "Imágenes" section of Editar producto: see, upload, mark as primary and delete
export function ProductImages({ productId }: ProductImagesProps) {
  const { data: images = [] } = useGetProductImagesQuery(productId);
  const [uploadImage] = useUploadProductImageMutation();
  const [setPrimaryImage] = useSetPrimaryProductImageMutation();
  const [deleteImage] = useDeleteProductImageMutation();
  const [errorMessage, setErrorMessage] = useState("");

  // Calls the API and, if it fails, shows why
  async function run(action: () => Promise<unknown>) {
    setErrorMessage("");
    try {
      await action();
    } catch (err: unknown) {
      setErrorMessage(getImageErrorMessage(err));
    }
  }

  async function onFileChosen(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    await run(() => uploadImage({ productId, file }).unwrap());
    input.value = ""; // so the same file can be chosen again
  }

  return (
    <section className={styles.section}>
      <h2 className={styles.title}>Imágenes</h2>

      {images.length === 0 && <p>Este producto no tiene imágenes.</p>}
      <ul className={styles.list}>
        {images.map((image, index) => (
          <li key={image.id} className={styles.card}>
            <img src={image.url} alt={`Imagen ${index + 1}`} className={styles.photo} />
            {image.isPrimary ? (
              <span className={styles.primary}>Principal</span>
            ) : (
              <button
                type="button"
                className={styles.button}
                aria-label={`Marcar la imagen ${index + 1} como principal`}
                onClick={() =>
                  void run(() => setPrimaryImage({ productId, imageId: image.id }).unwrap())
                }
              >
                Marcar como principal
              </button>
            )}
            <button
              type="button"
              className={styles.button}
              aria-label={`Borrar la imagen ${index + 1}`}
              onClick={() => void run(() => deleteImage({ productId, imageId: image.id }).unwrap())}
            >
              Borrar
            </button>
          </li>
        ))}
      </ul>

      <label className={styles.upload}>
        Subir imagen
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => void onFileChosen(event)}
        />
      </label>
      <p className={styles.hint}>JPG, PNG o WEBP, de hasta 2 MB.</p>
      {errorMessage && <p className="error">{errorMessage}</p>}
    </section>
  );
}
