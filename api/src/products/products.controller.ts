import { Controller, Get, Query } from "@nestjs/common";
import { ProductsService } from "./products.service";
import { ListProductsQueryDto } from "./dto/list-products-query.dto";

@Controller("products")
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get() // GET /api/v1/products?page=2&sort=price_asc
  async findAll(@Query() query: ListProductsQueryDto) {
    return this.productsService.findAll(query.page, query.sort);
  }
}
