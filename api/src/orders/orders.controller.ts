import { Body, Controller, Get, Post, Req, UnauthorizedException, UseGuards } from "@nestjs/common";
import type { Request } from "express";
import { AuthGuard } from "../auth/auth.guard";
import { CreateOrderDto } from "./create-order.dto";
import { OrdersService } from "./orders.service";

@Controller("orders")
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get("usual-address")
  @UseGuards(AuthGuard)
  getUsualAddress(@Req() request: Request) {
    if (!request.user) {
      throw new UnauthorizedException("No has iniciado sesión");
    }

    return this.ordersService.findUsualAddress(request.user.id);
  }

  @Post()
  @UseGuards(AuthGuard)
  create(@Req() request: Request, @Body() order: CreateOrderDto) {
    if (!request.user) {
      throw new UnauthorizedException("No has iniciado sesión");
    }

    return this.ordersService.createOrder(request.user.id, order);
  }

  @Get("shipping-cost")
  getShippingCost() {
    return { shippingCost: Number(process.env.SHIPPING_COST) };
  }

  @Get("mine")
  @UseGuards(AuthGuard)
  getMine(@Req() request: Request) {
    if (!request.user) {
      throw new UnauthorizedException("No has iniciado sesión");
    }

    return this.ordersService.findMine(request.user.id);
  }
}
