import produtosData from "../produtos.json";

/**
 * Search products by name or category.
 * Currently uses the local JSON data as the source of truth for search,
 * which is faster and sufficient given the current architecture.
 *
 * @param {string} query - The search term
 * @returns {Array} - Array of matching products with their generated IDs
 */
const allProducts = Array.isArray(produtosData)
  ? produtosData.flatMap((entry, entryIndex) =>
      Array.isArray(entry.produtos)
        ? entry.produtos.map((produto, prodIndex) => ({
            ...produto,
            categoria: entry.categoria,
            id: produto.id || `${entryIndex}-${prodIndex}`,
          }))
        : [
            {
              ...entry,
              categoria: entry.categoria,
              id: entry.id || String(entryIndex),
            },
          ],
    )
  : [];

export const searchProducts = (query) => {
  if (!query || query.length < 2) return [];

  const lowerQuery = query.toLowerCase();

  return allProducts
    .filter(
      (produto) =>
        produto.categoria.toLowerCase().includes(lowerQuery) ||
        produto.nome.toLowerCase().includes(lowerQuery),
    )
    .map((produto) => ({
      ...produto,
      cartId: `${produto.categoria}-${produto.nome}`,
    }));
};
