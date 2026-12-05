import { Category, Product } from "@/types/InitialStatus";

export function getCategoriesWithProducts(
  categories: Category[],
  products: Product[],
  isPremiumMember = false,
): Category[] {
  const categoryIdsWithProducts = new Set(
    products.map((product) => product.category_id),
  );
  return categories.filter(
    (category) =>
      categoryIdsWithProducts.has(category.id) &&
      (!category.premium || isPremiumMember),
  );
}

export function getUncategorizedProducts(
  categories: Category[],
  products: Product[],
): Product[] {
  const categoryIds = new Set(categories.map((category) => category.id));

  return products.filter(
    (product) =>
      !categoryIds.has(product.category_id || "") || !product.category_id,
  );
}

export function deduplicateProductsByProductId(products: Product[]): Product[] {
  const productsById = new Map<string, Product>();

  for (const product of products) {
    if (!productsById.has(product.product_id)) {
      productsById.set(product.product_id, product);
    } else if (product.selected_variant?.default_variant === true) {
      productsById.set(product.product_id, product);
    }
  }

  return Array.from(productsById.values());
}
