/**
 * Stable public Product projection.
 *
 * This whitelist is the boundary between persistence records and anonymous
 * menu responses. Recipe, ingredient, cost and soft-delete fields are
 * intentionally not part of the interface.
 */
export const toPublicProduct = (product) => ({
  id: product.id,
  categoryId: product.categoryId,
  name: product.name,
  description: product.description,
  price: product.price,
  status: product.status,
  imageUrl: product.imageUrl,
  createdAt: product.createdAt,
  updatedAt: product.updatedAt,
  category: product.category,
});

export const toPublicProducts = (products) => products.map(toPublicProduct);
