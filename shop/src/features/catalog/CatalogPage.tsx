import { Pagination } from "@furniro/ui";
import { ProductCard } from "./ProductCard";
import styles from "./ProductCard.module.css";
import pageStyles from "./CatalogPage.module.css";
import { useGetProductsQuery } from "./catalogApi";
import { formatEuro, priceWithTax } from "../../lib/money";
import { useState } from "react";
import { type ProductSort } from "./product";
import { CategoryList } from "./CategoryList";

const PAGE_SIZE = 16;

type CatalogPageProps = {
  categoryId?: string;
};

export function CatalogPage({ categoryId }: Readonly<CatalogPageProps>) {
  const [page, setPage] = useState<number>(1);
  const [sort, setSort] = useState<ProductSort | "">("");
  const { data, isLoading, error } = useGetProductsQuery({
    page: page,
    sort: sort || undefined,
    categoryId,
  });

  if (isLoading) return <p>Cargando productos...</p>;
  if (error) return <p>No se han podido cargar los productos.</p>;
  if (data?.total === 0) {
    return (
      <>
        <CategoryList />
        <p>{categoryId ? "No hay productos en esta categoría" : "Todavía no hay productos"}</p>
      </>
    );
  }

  const total = data?.total ?? 0;
  const firstItem = (page - 1) * PAGE_SIZE + 1;
  const lastItem = Math.min(page * PAGE_SIZE, total);
  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <>
      <CategoryList />
      <div className={pageStyles.toolbar}>
        <p>
          Mostrando {firstItem}–{lastItem} de {total} resultados
        </p>
        <div className={pageStyles.sort}>
          <label htmlFor="sort">Ordenar por</label>
          <select
            id="sort"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as ProductSort | "");
              setPage(1); // a new order always starts on page 1
            }}
          >
            <option value="">Por defecto</option>
            <option value="price_asc">Precio: de menor a mayor</option>
            <option value="price_desc">Precio: de mayor a menor</option>
          </select>
        </div>
      </div>

      <section className={styles.cardContainer}>
        {data?.products.map((product) => (
          <ProductCard
            key={product.id}
            imgURL={product.imgURL}
            title={product.title}
            description={product.description}
            price={formatEuro(priceWithTax(Number(product.basePrice), Number(product.taxRate)))}
          ></ProductCard>
        ))}
      </section>

      <Pagination
        currentPage={page}
        totalPages={totalPages}
        onPageChange={setPage}
        previousLabel="Anterior"
        nextLabel="Siguiente"
        className={pageStyles.pagination}
      />
    </>
  );
}
