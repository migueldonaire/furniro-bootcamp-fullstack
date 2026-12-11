import { Link, useNavigate, useParams } from "react-router";
import { useGetAdminProductQuery, useUpdateAdminProductMutation } from "./productsApi";
import { ProductForm, type DirtyFields, type ProductFormData } from "./ProductForm";
import { ProductImages } from "./ProductImages";
import table from "../../components/Table/Table.module.css";

// RTK Query gives the error as { status: 404, ... } when the API answers 404
function isNotFound(error: unknown): boolean {
  return typeof error === "object" && error !== null && "status" in error && error.status === 404;
}

export function EditProductPage() {
  const { productId = "" } = useParams();
  const navigate = useNavigate();
  const { data: product, isLoading, isError, error } = useGetAdminProductQuery(productId);
  const [updateProduct] = useUpdateAdminProductMutation();

  // Only the fields Luis has changed: sending the others would overwrite them
  // (e.g. the stock, if a customer buys while the form is open).
  // If the API fails, ProductForm catches the error and shows it
  const onSubmit = async (product: ProductFormData, dirtyFields: DirtyFields) => {
    const changes = Object.fromEntries(
      Object.entries(product).filter(([field]) => dirtyFields[field as keyof ProductFormData]),
    );
    await updateProduct({ id: productId, ...changes }).unwrap();
    void navigate("/products");
  };

  return (
    <section>
      <div>
        <Link to="/products">← Volver a productos</Link>
        <div className={table.pageHeader}>
          <div>
            <h1 className={table.title}>Editar Producto</h1>
            <p className={table.subtitle}>Cambia los datos del producto y guarda los cambios.</p>
          </div>
        </div>

        {isLoading && <p>Cargando producto...</p>}
        {isError && (
          <p className="error">
            {isNotFound(error) ? "Producto no encontrado" : "Error al cargar el producto."}
          </p>
        )}
        {/* The form is only drawn when the product has arrived, so it starts with its data */}
        {product && (
          <ProductForm
            defaultValues={{
              name: product.name,
              sku: product.sku,
              basePrice: Number(product.basePrice),
              stock: product.stock,
              categoryId: product.categoryId,
              taxRate: Number(product.taxRate),
            }}
            submitLabel="Guardar cambios"
            errorMessage="No se han podido guardar los cambios."
            onSubmit={onSubmit}
          />
        )}
        {/* The photos are uploaded at once, they do not wait for «Guardar cambios» */}
        {product && <ProductImages productId={productId} />}
      </div>
    </section>
  );
}
