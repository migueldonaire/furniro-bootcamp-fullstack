import { Link, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { productCategories, useCreateAdminProductMutation } from "./productsApi";
import table from "../../components/Table/Table.module.css";
import styles from "./NewProductPage.module.css";

const productSchema = z.object({
  name: z.string().min(1, "El nombre no puede estar vacío"),
  sku: z.string().min(1, "El SKU no puede estar vacío"),
  basePrice: z
    .number({ error: "El precio debe ser un número" })
    .positive("El precio debe ser un número positivo"),
  stock: z
    .number({ error: "El stock debe ser un número" })
    .int("El stock debe ser un número entero")
    .nonnegative("El stock no puede ser un número negativo"),
  categoryId: z.string().min(1, "La categoría es obligatoria"),
  taxRate: z
    .number({ error: "El IVA debe ser un número" })
    .min(0, "El IVA debe ser un número positivo")
    .max(100, "El IVA no puede superar el 100%")
    .optional(),
});

type ProductFormData = z.infer<typeof productSchema>;

// The API answers in English: the page shows its own Spanish text by status code
function getProductErrorMessage(err: unknown): string {
  if (typeof err === "object" && err !== null && "status" in err && err.status === 409) {
    return "Ya existe un producto con ese SKU";
  }
  return "No se ha podido crear el producto.";
}

export function NewProductPage() {
  const navigate = useNavigate();
  const [createProduct] = useCreateAdminProductMutation();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      sku: "",
      basePrice: 0,
      stock: 0,
      categoryId: "",
      taxRate: 21,
    },
  });

  const onSubmit = async (productData: ProductFormData) => {
    try {
      await createProduct(productData).unwrap();
      void navigate("/products");
    } catch (err: unknown) {
      setError("root", { message: getProductErrorMessage(err) });
    }
  };

  return (
    <section>
      <div>
        <Link to="/products">← Volver a productos</Link>
        <div className={table.pageHeader}>
          <div>
            <h1 className={table.title}>Crear Producto</h1>
            <p className={table.subtitle}>Completa los datos para crear un nuevo producto.</p>
          </div>
        </div>

        <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="name">
              Nombre
            </label>
            <input
              className={styles.input}
              id="name"
              type="text"
              autoComplete="off"
              placeholder="Nombre del producto"

              aria-invalid={errors.name ? "true" : "false"}
              {...register("name")}
            />
            {errors.name && <p className={styles.error}>{errors.name.message}</p>}
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="sku">
              SKU
            </label>
            <input
              className={styles.input}
              id="sku"
              type="text"
              autoComplete="off"
              placeholder="Código del producto"

              aria-invalid={errors.sku ? "true" : "false"}
              {...register("sku")}
            />
            {errors.sku && <p className={styles.error}>{errors.sku.message}</p>}
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="basePrice">
              Precio sin IVA
            </label>
            <input
              className={styles.input}
              id="basePrice"
              type="number"
              step="0.01"
              autoComplete="off"
              placeholder="Precio del producto"

              aria-invalid={errors.basePrice ? "true" : "false"}
              {...register("basePrice", { valueAsNumber: true })}
            />
            {errors.basePrice && <p className={styles.error}>{errors.basePrice.message}</p>}
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="stock">
              Stock
            </label>
            <input
              className={styles.input}
              id="stock"
              type="number"
              step="1"
              autoComplete="off"
              placeholder="Cantidad en stock"
              aria-invalid={errors.stock ? "true" : "false"}
              {...register("stock", { valueAsNumber: true })}
            />
            {errors.stock && <p className={styles.error}>{errors.stock.message}</p>}
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="categoryId">
              Categoría
            </label>
            <select
              className={styles.input}
              id="categoryId"
              aria-invalid={errors.categoryId ? "true" : "false"}
              {...register("categoryId")}
            >
              <option value="">Selecciona una categoría</option>
              {productCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {errors.categoryId && <p className={styles.error}>{errors.categoryId.message}</p>}
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="taxRate">
              IVA (opcional)
            </label>
            <input
              className={styles.input}
              id="taxRate"
              type="number"
              step="0.01"
              autoComplete="off"
              placeholder="Tasa de impuesto"

              aria-invalid={errors.taxRate ? "true" : "false"}
              {...register("taxRate", {
                setValueAs: (value: string) => (value === "" ? undefined : Number(value)),
              })}
            />
            {errors.taxRate && <p className={styles.error}>{errors.taxRate.message}</p>}
          </div>
          {errors.root && (
            <p role="alert" className={styles.error}>
              {errors.root.message}
            </p>
          )}
          <button className={styles.submit} type="submit" disabled={isSubmitting}>
            Crear Producto
          </button>
        </form>
      </div>
    </section>
  );
}
