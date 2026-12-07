import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { getAddToCartError, itemAdded, type CartItem } from "./cartSlice";

type Props = { product: Omit<CartItem, "quantity"> };

const quantitySchema = z.object({
  quantity: z.number({ error: "La cantidad mínima es 1" }).int().min(1, "La cantidad mínima es 1"),
});

type QuantityForm = z.infer<typeof quantitySchema>;

export function AddToCartButton({ product }: Props) {
  const dispatch = useAppDispatch();
  const items = useAppSelector((state) => state.cart.items);
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    getValues,
    control,
    formState: { errors },
  } = useForm<QuantityForm>({
    resolver: zodResolver(quantitySchema),
    defaultValues: { quantity: 1 },
  });
  const quantity = useWatch({ control, name: "quantity" });
  const isOverStock = getAddToCartError(items, { ...product, quantity: quantity || 1 }) !== null;

  function onSubmit({ quantity }: QuantityForm) {
    const newItem = { ...product, quantity };
    const message = getAddToCartError(items, newItem);
    if (message !== null) {
      setError("quantity", { type: "stock", message });
      return;
    }
    dispatch(itemAdded(newItem));
  }

  function changeQuantity(step: number) {
    const current = getValues("quantity") || 1;
    setValue("quantity", Math.min(product.stock, Math.max(1, current + step)));
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)}>
      <div>
        <button type="button" aria-label="Restar una unidad" onClick={() => changeQuantity(-1)}>
          −
        </button>
        <input
          type="number"
          aria-label="Cantidad"
          {...register("quantity", { valueAsNumber: true })}
        />
        <button type="button" aria-label="Sumar una unidad" onClick={() => changeQuantity(1)}>
          +
        </button>
      </div>
      <button type="submit" aria-disabled={isOverStock}>
        Añadir al carrito
      </button>
      {errors.quantity && <p role="alert">{errors.quantity.message}</p>}
    </form>
  );
}
