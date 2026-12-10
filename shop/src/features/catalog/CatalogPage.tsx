import { Pagination } from "@furniro/ui";
import { ProductCard } from "./ProductCard";
import styles from "./ProductCard.module.css";
import pageStyles from "./CatalogPage.module.css";
import { useGetCategoriesQuery, useGetProductsQuery } from "./catalogApi";
import { formatEuro, priceWithTax } from "../../lib/money";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { type ProductSort } from "./product";
import { CategoryFilterModal } from "./CategoryFilterModal";
import filtersIcon from "../../assets/icons/filters.svg";

const PAGE_SIZE = 16;

export function CatalogPage() {
  const [page, setPage] = useState<number>(1);
  const [sort, setSort] = useState<ProductSort | "">("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("search") ?? "";
  const [pageSearch, setPageSearch] = useState(search);
  if (pageSearch !== search) {
    setPageSearch(search);
    setPage(1);
  }
  const { data: categories = [] } = useGetCategoriesQuery();
  const { data, isLoading, error } = useGetProductsQuery({
    page: page,
    sort: sort || undefined,
    categoryIds: selectedIds,
    search: search || undefined,
  });

  function changeFilter(ids: string[]) {
    setSelectedIds(ids);
    setPage(1);
  }

  function clearSearch() {
    setSearchParams({});
  }

  function getEmptyMessage() {
    if (search) return `No hay productos que coincidan con "${search}"`;
    if (selectedIds.length > 0) return "No hay productos en estas categorías";
    return "Todavía no hay productos";
  }

  if (isLoading) return <p>Cargando productos...</p>;
  if (error) return <p>No se han podido cargar los productos.</p>;

  const total = data?.total ?? 0;
  const firstItem = (page - 1) * PAGE_SIZE + 1;
  const lastItem = Math.min(page * PAGE_SIZE, total);
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const selectedCategories = categories.filter((category) => selectedIds.includes(category.id));

  return (
    <>
      <div className={pageStyles.toolbar}>
        <button
          type="button"
          className={pageStyles.filterButton}
          onClick={() => setIsFilterOpen(true)}
        >
          <img src={filtersIcon} alt="" />
          Filtros
          {selectedIds.length > 0 && <span className={pageStyles.badge}>{selectedIds.length}</span>}
        </button>
        <span className={pageStyles.divider} aria-hidden="true" />
        {total > 0 && (
          <p>
            Mostrando {firstItem}–{lastItem} de {total} resultados
          </p>
        )}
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

      {(search || selectedCategories.length > 0) && (
        <div className={pageStyles.chips}>
          {search && (
            <span className={`${pageStyles.chip} ${pageStyles.searchChip}`}>
              <span className={pageStyles.chipText}>Búsqueda: {search}</span>
              <button type="button" aria-label="Quitar búsqueda" onClick={clearSearch}>
                ×
              </button>
            </span>
          )}
          {selectedCategories.map((category) => (
            <span key={category.id} className={pageStyles.chip}>
              {category.name}
              <button
                type="button"
                aria-label={`Quitar ${category.name}`}
                onClick={() => changeFilter(selectedIds.filter((id) => id !== category.id))}
              >
                ×
              </button>
            </span>
          ))}
          <button
            type="button"
            className={pageStyles.clearAll}
            onClick={() => {
              changeFilter([]);
              clearSearch();
            }}
          >
            Limpiar todo
          </button>
        </div>
      )}

      {total === 0 ? (
        <p>{getEmptyMessage()}</p>
      ) : (
        <>
          <section className={styles.cardContainer}>
            {data?.products.map((product) => (
              <ProductCard
                key={product.id}
                id={product.id}
                imgURL={product.imgURL}
                title={product.title}
                description={product.description}
                price={formatEuro(priceWithTax(Number(product.basePrice), Number(product.taxRate)))}
                isSoldOut={product.stock === 0}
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
      )}

      {isFilterOpen && (
        <CategoryFilterModal
          categories={categories}
          selectedIds={selectedIds}
          onApply={(ids) => {
            changeFilter(ids);
            setIsFilterOpen(false);
          }}
          onClose={() => setIsFilterOpen(false)}
        />
      )}
    </>
  );
}
