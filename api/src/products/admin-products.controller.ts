import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Query,
  Param,
  ParseUUIDPipe,
  UseGuards,
  Body,
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AdminProductsService } from "./admin-products.service";
import { AuthGuard } from "../auth/auth.guard";
import { AdminGuard } from "../auth/admin.guard";
import { ListAdminProductsQueryDto } from "./dto/list-admin-products-query.dto";
import { CreateAdminProductDto } from "./dto/create-admin-product.dto";
import { UpdateAdminProductDto } from "./dto/update-admin-product.dto";

@ApiTags("Admin Products")
@Controller("admin/products")
export class AdminProductsController {
  constructor(private readonly adminProductsService: AdminProductsService) {}

  @Get()
  @UseGuards(AuthGuard, AdminGuard)
  async findAll(@Query() query: ListAdminProductsQueryDto) {
    return this.adminProductsService.findAll(
      query.page,
      query.limit,
      query.search,
      query.status,
      query.category,
      query.sort,
    );
  }

  @Post()
  @UseGuards(AuthGuard, AdminGuard)
  async create(@Body() product: CreateAdminProductDto) {
    return this.adminProductsService.create(product);
  }

  // ParseUUIDPipe: an id that is not a UUID gets a 400 instead of a database error (500)
  @Get(":id")
  @UseGuards(AuthGuard, AdminGuard)
  async findOne(@Param("id", ParseUUIDPipe) id: string) {
    return this.adminProductsService.findOne(id);
  }

  @Patch(":id")
  @UseGuards(AuthGuard, AdminGuard)
  async update(@Param("id", ParseUUIDPipe) id: string, @Body() changes: UpdateAdminProductDto) {
    return this.adminProductsService.update(id, changes);
  }

  // DELETE does not delete: it deactivates the product (status INACTIVE)
  @Delete(":id")
  @UseGuards(AuthGuard, AdminGuard)
  async deactivate(@Param("id", ParseUUIDPipe) id: string) {
    return this.adminProductsService.deactivate(id);
  }

  @Patch(":id/images/:imageId/primary")
  @UseGuards(AuthGuard, AdminGuard)
  async setPrimaryImage(
    @Param("id", ParseUUIDPipe) id: string,
    @Param("imageId", ParseUUIDPipe) imageId: string,
  ) {
    return this.adminProductsService.setPrimaryImage(id, imageId);
  }

  @Delete(":id/images/:imageId")
  @UseGuards(AuthGuard, AdminGuard)
  async deleteImage(
    @Param("id", ParseUUIDPipe) id: string,
    @Param("imageId", ParseUUIDPipe) imageId: string,
  ) {
    return this.adminProductsService.deleteImage(id, imageId);
  }
}
