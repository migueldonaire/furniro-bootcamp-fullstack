// plural(1, "pedido", "pedidos") -> "1 pedido"; plural(3, "pedido", "pedidos") -> "3 pedidos"
export function plural(count: number, singular: string, pluralWord: string): string {
  return `${count} ${count === 1 ? singular : pluralWord}`;
}
