import { Link, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { productCategories, useCreateAdminProductMutation } from "./productsApi";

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

function getProductErrorMessage(err: unknown): string {
  if (typeof err === "object" && err !== null && "status" in err) {
    if (
      "data" in err &&
      typeof err.data === "object" &&
      err.data !== null &&
      "message" in err.data &&
      typeof err.data.message === "string"
    ) {
      return err.data.message;
    }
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
        <h1>Crear Producto</h1>
        <p>Completa los datos para crear un nuevo producto.</p>

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div>
            <label htmlFor="name">Nombre</label>
            <input
              id="name"
              type="text"
              autoComplete="off"
              placeholder="Nombre del producto"

              aria-invalid={errors.name ? "true" : "false"}
              {...register("name")}
            />
            {errors.name && <p>{errors.name.message}</p>}
          </div>

          <div>
            <label htmlFor="sku">SKU</label>
            <input
              id="sku"
              type="text"
              autoComplete="off"
              placeholder="Código del producto"

              aria-invalid={errors.sku ? "true" : "false"}
              {...register("sku")}
            />
            {errors.sku && <p>{errors.sku.message}</p>}
          </div>

          <div>
            <label htmlFor="basePrice">Precio sin IVA</label>
            <input
              id="basePrice"
              type="number"
              step="0.01"
              autoComplete="off"
              placeholder="Precio del producto"

              aria-invalid={errors.basePrice ? "true" : "false"}
              {...register("basePrice", { valueAsNumber: true })}
            />
            {errors.basePrice && <p>{errors.basePrice.message}</p>}
          </div>

          <div>
            <label htmlFor="stock">Stock</label>
            <input
              id="stock"
              type="number"
              step="1"
              autoComplete="off"
              placeholder="Cantidad en stock"
              aria-invalid={errors.stock ? "true" : "false"}
              {...register("stock", { valueAsNumber: true })}
            />
            {errors.stock && <p>{errors.stock.message}</p>}
          </div>

          <div>
            <label htmlFor="categoryId">Categoría</label>
            <select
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
            {errors.categoryId && <p>{errors.categoryId.message}</p>}
          </div>

          <div>
            <label htmlFor="taxRate">IVA (opcional)</label>
            <input
              id="taxRate"
              type="number"
              step="0.01"
              autoComplete="off"
              placeholder="Tasa de impuesto"

              aria-invalid={errors.taxRate ? "true" : "false"}
              {...register("taxRate", { valueAsNumber: true })}
            />
            {errors.taxRate && <p>{errors.taxRate.message}</p>}
          </div>
          {errors.root && <p role="alert">{errors.root.message}</p>}
          <button type="submit" disabled={isSubmitting}>
            Crear Producto
          </button>
        </form>
      </div>
    </section>
  );
}
