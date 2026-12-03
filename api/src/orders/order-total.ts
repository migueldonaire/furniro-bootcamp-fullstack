// The only place of the order total rule: its lines with VAT + shipping (VAT included),
// rounded to cents at the end. Every screen that shows an order total uses it.
// Needs the order as "o", its lines LEFT JOINed as "ol" and GROUP BY o.id.
export const ORDER_TOTAL_SQL =
  "ROUND(COALESCE(SUM(ol.unit_price * ol.quantity * (1 + ol.tax_rate / 100)), 0) + o.shipping_cost, 2)";
