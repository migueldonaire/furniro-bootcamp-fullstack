import { UnauthorizedException } from "@nestjs/common";
import { GUARDS_METADATA } from "@nestjs/common/constants";
import type { Request } from "express";
import { AuthGuard } from "../auth/auth.guard";
import { OrdersController } from "./orders.controller";
import type { OrdersService, UsualAddress } from "./orders.service";

describe("OrdersController.getUsualAddress", () => {
  it("returns the usual address of the authenticated user", async () => {
    const address: UsualAddress = {
      fullName: "Ana López",
      phone: "611223344",
      street: "C/ Colón 10",
      city: "Valencia",
      province: "Valencia",
      postalCode: "46004",
      country: "ES",
    };
    const findUsualAddress = jest.fn().mockResolvedValue(address);
    const ordersService = { findUsualAddress } as unknown as OrdersService;
    const controller = new OrdersController(ordersService);
    const request = { user: { id: "user-1" } } as Request;

    const result = await controller.getUsualAddress(request);

    expect(findUsualAddress).toHaveBeenCalledWith("user-1");
    expect(result).toEqual(address);
  });
});

describe("OrdersController.create", () => {
  const order = {
    items: [{ productId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", quantity: 2 }],
    address: {
      fullName: "Ana López",
      phone: "611223344",
      street: "Calle Colón 12",
      city: "Valencia",
      province: "Valencia",
      postalCode: "46001",
      country: "ES",
    },
  };

  it("rejects order creation without an authenticated user", async () => {
    const createOrder = jest.fn();
    const ordersService = { createOrder } as unknown as OrdersService;
    const controller = new OrdersController(ordersService);
    const request = {} as Request;

    const result = (async () => controller.create(request, order))();

    await expect(result).rejects.toThrow(UnauthorizedException);
    expect(createOrder).not.toHaveBeenCalled();
  });

  it("creates an order for the authenticated user", async () => {
    const created = {
      id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      status: "PENDING" as const,
      total: "250.00",
    };
    const createOrder = jest.fn().mockResolvedValue(created);
    const ordersService = { createOrder } as unknown as OrdersService;
    const controller = new OrdersController(ordersService);
    const request = { user: { id: "user-1" } } as Request;

    const result = await controller.create(request, order);

    expect(createOrder).toHaveBeenCalledWith("user-1", order);
    expect(result).toEqual(created);
  });

  it("protects the order creation route with AuthGuard", () => {
    const createMethod = Object.getOwnPropertyDescriptor(OrdersController.prototype, "create")
      ?.value as object;
    const guards = Reflect.getMetadata(GUARDS_METADATA, createMethod) as unknown[];

    expect(guards).toContain(AuthGuard);
  });
});

describe("OrdersController.getShippingCost", () => {
  it("returns the shipping cost from the environment", () => {
    process.env.SHIPPING_COST = "8";
    const controller = new OrdersController({} as OrdersService);

    const result = controller.getShippingCost();

    expect(result).toEqual({ shippingCost: 8 });
  });
});
