import { NavLink } from "react-router";
import { useGetCategoriesQuery } from "./catalogApi";
import styles from "./CategoryList.module.css";

function linkClass({ isActive }: { isActive: boolean }) {
  return isActive ? `${styles.link} ${styles.active}` : styles.link;
}

export function CategoryList() {
  const { data: categories } = useGetCategoriesQuery();

  if (!categories) return null;

  return (
    <nav aria-label="Categorías">
      <ul className={styles.list}>
        <li>
          <NavLink className={linkClass} to="/" end>
            Todas
          </NavLink>
        </li>
        {categories.map((category) => (
          <li key={category.id}>
            <NavLink className={linkClass} to={`/categories/${category.id}`}>
              {category.name}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
