export const orderDateFormatter = new Intl.DateTimeFormat("es-ES", { dateStyle: "medium" });

export const orderStatusLabels = {
  PENDING: "Pendiente",
  SHIPPED: "Enviado",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
};
