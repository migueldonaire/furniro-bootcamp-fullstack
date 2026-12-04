import { Pool } from "pg";
import { CategoriesService, type Category } from "./categories.service";

describe("CategoriesService", () => {
  const fakePool = { query: jest.fn<Promise<{ rows: Category[] }>, [string]>() };
  const categoriesService = new CategoriesService(fakePool as unknown as Pool);

  beforeEach(() => fakePool.query.mockReset());

  it("Scenario: View the list of categories", async () => {
    // Dado
    const rows: Category[] = [
      { id: "c0000000-0000-4000-8000-000000000001", name: "Sillas" },
      { id: "c0000000-0000-4000-8000-000000000002", name: "Mesas" },
      { id: "c0000000-0000-4000-8000-000000000003", name: "Sofás" },
      { id: "c0000000-0000-4000-8000-000000000004", name: "Lámparas" },
      { id: "c0000000-0000-4000-8000-000000000005", name: "Dormitorio" },
      { id: "c0000000-0000-4000-8000-000000000006", name: "Decoración" },
    ];
    fakePool.query.mockResolvedValue({ rows });

    // Cuando
    const categories = await categoriesService.findAll();

    // Entonces
    expect(categories.map((category) => category.name)).toEqual([
      "Sillas",
      "Mesas",
      "Sofás",
      "Lámparas",
      "Dormitorio",
      "Decoración",
    ]);
    expect(fakePool.query.mock.calls[0][0]).toContain("ORDER BY id");
  });
});
