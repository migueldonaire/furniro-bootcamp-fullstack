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
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBody, ApiConsumes, ApiTags } from "@nestjs/swagger";
import { uploadImage, validateImage, type UploadedImage } from "./product-image";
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

  @Get(":id/images")
  @UseGuards(AuthGuard, AdminGuard)
  async listImages(@Param("id", ParseUUIDPipe) id: string) {
    return this.adminProductsService.listImages(id);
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

  // FileInterceptor reads the file sent in the "file" field of the form (multipart/form-data)
  @Post(":id/images")
  @UseGuards(AuthGuard, AdminGuard)
  @UseInterceptors(FileInterceptor("file"))
  // Only for Swagger: shows a button to choose the file
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: { type: "object", properties: { file: { type: "string", format: "binary" } } },
  })
  async addImage(
    @Param("id", ParseUUIDPipe) id: string,
    @UploadedFile() file: UploadedImage | undefined,
  ) {
    if (!file) {
      throw new BadRequestException("Falta la imagen");
    }
    validateImage(file); // 400 if it is not JPG, PNG or WEBP, or is bigger than 2 MB
    await this.adminProductsService.findOne(id); // 404 if the product does not exist, before uploading

    const url = await uploadImage(id, file); // to Supabase Storage
    return this.adminProductsService.addImage(id, url); // the first one is the primary
  }
}
