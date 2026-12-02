import { useParams } from "react-router";
import { useGetCategoriesQuery } from "./catalogApi";
import { CatalogPage } from "./CatalogPage";
import { CategoryList } from "./CategoryList";

export function CategoryPage() {
  const { categoryId } = useParams();
  const { data: categories, isLoading, error } = useGetCategoriesQuery();

  if (isLoading) return <p>Cargando categoría...</p>;
  if (error) return <p>No se ha podido cargar la categoría.</p>;

  const category = categories?.find((item) => item.id === categoryId);

  if (!category) {
    return (
      <>
        <CategoryList />
        <p>Categoría no encontrada</p>
      </>
    );
  }

  return (
    <section>
      <h1>{category.name}</h1>
      <CatalogPage key={category.id} categoryId={category.id} />
    </section>
  );
}
