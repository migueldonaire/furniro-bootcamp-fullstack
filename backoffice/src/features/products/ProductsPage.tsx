import {
  productCategories,
  type SortOption,
  useGetAdminProductsQuery,
  useDeactivateAdminProductMutation,
  useUpdateAdminProductMutation,
  type ProductStatus,
} from "./productsApi";
import { formatEuro } from "../../lib/money";
import { useEffect, useState } from "react";
import table from "../../components/Table/Table.module.css";
import styles from "./ProductsPage.module.css";
import { Pagination } from "@furniro/ui";
import { Link } from "react-router";

// Color of the status label of each product
const STATUS_BADGE_CLASSES: Record<ProductStatus, string> = {
  ACTIVE: table.badgeSuccess,
  INACTIVE: table.badgeDanger,
};

export function ProductsPage() {
  const [status, setStatus] = useState<ProductStatus | "">("");
  const [category, setCategory] = useState<string>("");
  const [sort, setSort] = useState<SortOption>("newest");
  const [searchText, setSearchText] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  // Both reload the list when they finish (invalidatesTags: ["Product"])
  const [deactivateProduct] = useDeactivateAdminProductMutation();
  const [updateProduct] = useUpdateAdminProductMutation();

  useEffect(() => {
    const trimmed = searchText.trim();
    if (trimmed === debouncedSearch) return;

    const handler = setTimeout(() => {
      setDebouncedSearch(trimmed);
      setPage(1);
    }, 500);

    return () => {
      clearTimeout(handler);
    };
  }, [searchText, debouncedSearch]);

  const {
    currentData: products,
    isFetching,
    isError,
  } = useGetAdminProductsQuery({
    status: status || undefined,
    category: category || undefined,
    sort: sort || "newest",
    search: debouncedSearch || undefined,
    page: page,
  });
  return (
    <section>
      <div>
        <div className={table.pageHeader}>
          <div>
            <h1 className={table.title}>Productos</h1>
            <p className={table.subtitle}>
              Administra tus productos, edita información y controla el stock.
            </p>
          </div>

          <Link className={styles.addButton} to="/products/new">
            + Agregar producto
          </Link>
        </div>
      </div>
      <div className={styles.filtersSearch}>
        <div className={`${table.search} ${styles.searchBox}`}>
          <label className="visuallyHidden" htmlFor="product-search">
            Buscar:
          </label>
          <input
            className={table.searchInput}
            type="search"
            id="product-search"
            placeholder="Buscar productos por nombre o por SKU"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
        <div>
          <label className="visuallyHidden" htmlFor="category-filter">
            Categoría:
          </label>
          <select
            className={styles.field}
            id="category-filter"
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            value={category}
          >
            <option value={""}>Todas</option>
            {productCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="visuallyHidden" htmlFor="status-filter">
            Estado:
          </label>
          <select
            className={styles.field}
            id="status-filter"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as "" | ProductStatus);
              setPage(1);
            }}
          >
            <option value={""}>Todos</option>
            <option value="ACTIVE">Activos</option>
            <option value="INACTIVE">Desactivados</option>
          </select>
        </div>
        <div>
          <label className="visuallyHidden" htmlFor="sort-filter">
            Ordenar por:
          </label>
          <select
            onChange={(e) => {
              setSort(e.target.value as SortOption);
              setPage(1);
            }}
            className={styles.field}
            id="sort-filter"
            value={sort}
          >
            <option value="newest">Más recientes</option>
            <option value="oldest">Más antiguos</option>
            <option value="priceAsc">Precio Ascendente</option>
            <option value="priceDesc">Precio Descendente</option>
          </select>
        </div>
      </div>
      {isFetching && <p>Cargando productos...</p>}
      {products?.data.length === 0 && <p>No hay productos disponibles.</p>}
      {isError && <p>Error al cargar los productos.</p>}
      {products && products.data.length > 0 && (
        <>
          <table className={table.table}>
            <thead className={table.tableHead}>
              <tr className={table.row}>
                <th className={table.headerCell}>Imagen</th>
                <th className={table.headerCell}>Nombre</th>
                <th className={table.headerCell}>Categoría</th>
                <th className={table.headerCell}>Precio sin IVA</th>
                <th className={table.headerCell}>Stock</th>
                <th className={table.headerCell}>Estado</th>
                <th className={table.headerCell}>Acciones</th>
              </tr>
            </thead>
            <tbody className={table.tableBody}>
              {products?.data.map((product) => (
                <tr key={product.id} className={`${table.row} ${styles.productRow}`}>
                  <td className={`${table.cell} ${styles.cellImage}`}>
                    {product.imageUrl ? (
                      <img src={product.imageUrl} alt={product.name} />
                    ) : (
                      <span>No hay imagen</span>
                    )}
                  </td>
                  <td className={`${table.cell} ${styles.cellName}`}>
                    <strong>{product.name}</strong>{" "}
                    <p>
                      <small>SKU: {product.sku}</small>
                    </p>
                  </td>
                  <td className={`${table.cell} ${styles.cellCategory}`}>{product.categoryName}</td>
                  <td className={`${table.cell} ${styles.cellPrice}`}>
                    {formatEuro(Number(product.basePrice))}
                  </td>
                  <td className={`${table.cell} ${styles.cellStock}`}>{product.stock}</td>
                  <td className={`${table.cell} ${styles.cellStatus}`}>
                    <span className={`${table.badge} ${STATUS_BADGE_CLASSES[product.status]}`}>
                      {product.status === "ACTIVE" ? "Activo" : "Desactivado"}
                    </span>
                  </td>
                  <td className={`${table.cell} ${styles.cellActions}`}>
                    <div className={styles.actions}>
                      <Link
                        aria-label={`Editar ${product.name}`}
                        to={`/products/${product.id}/edit`}
                        className={styles.editButton}
                      >
                        <svg
                          viewBox="0 0 24 24"
                          width="18"
                          height="18"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M17 3l4 4L8 20H4v-4L17 3z" />
                          <path d="m14 6 4 4" />
                        </svg>
                      </Link>
                      {/* An active product can be deactivated, and an inactive one activated */}
                      {product.status === "ACTIVE" ? (
                        <button
                          type="button"
                          aria-label={`Desactivar ${product.name}`}
                          title="Desactivar"
                          className={styles.statusButton}
                          onClick={() => void deactivateProduct(product.id)}
                        >
                          {/* Trash can: the product goes "to the bin" (it is hidden, not deleted) */}
                          <svg
                            viewBox="0 0 24 24"
                            width="18"
                            height="18"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M3 6h18" />
                            <path d="M8 6V4h8v2" />
                            <path d="M19 6l-1 14H6L5 6" />
                            <path d="M10 11v6M14 11v6" />
                          </svg>
                        </button>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Activar ${product.name}`}
                          title="Activar"
                          className={styles.statusButton}
                          onClick={() => void updateProduct({ id: product.id, status: "ACTIVE" })}
                        >
                          {/* Restore arrow: the product comes back "from the bin" */}
                          <svg
                            viewBox="0 0 24 24"
                            width="18"
                            height="18"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                            <path d="M3 3v5h5" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            currentPage={page}
            totalPages={Math.ceil(products.pagination.total / products.pagination.limit)}
            onPageChange={(p) => setPage(p)}
          />
        </>
      )}
    </section>
  );
}
