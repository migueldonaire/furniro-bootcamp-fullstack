import { Link, useNavigate } from "react-router";
import { useCreateAdminProductMutation } from "./productsApi";
import { ProductForm, type ProductFormData } from "./ProductForm";
import table from "../../components/Table/Table.module.css";

export function NewProductPage() {
  const navigate = useNavigate();
  const [createProduct] = useCreateAdminProductMutation();

  // If the API fails, ProductForm catches the error and shows it
  const onSubmit = async (productData: ProductFormData) => {
    await createProduct(productData).unwrap();
    void navigate("/products");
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

        <ProductForm
          defaultValues={{
            name: "",
            sku: "",
            basePrice: 0,
            stock: 0,
            categoryId: "",
            taxRate: 21,
          }}
          submitLabel="Crear Producto"
          errorMessage="No se ha podido crear el producto."
          onSubmit={onSubmit}
        />
      </div>
    </section>
  );
}
