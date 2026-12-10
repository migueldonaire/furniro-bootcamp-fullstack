import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { ApiCookieAuth, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import { AdminGuard } from "../auth/admin.guard";
import { AuthGuard } from "../auth/auth.guard";
import { AdminUsersService } from "./admin-users.service";
import { ListAdminUsersQueryDto } from "./dto/list-admin-users-query.dto";
import { UpdateUserStatusDto } from "./dto/update-user-status.dto";

@UseGuards(AuthGuard, AdminGuard)
@ApiCookieAuth("access_token")
@ApiTags("admin-users")
@Controller("admin/users")
export class AdminUsersController {
  constructor(private readonly adminUsersService: AdminUsersService) {}

  @Get()
  findAll(@Query() query: ListAdminUsersQueryDto) {
    return this.adminUsersService.findAll(query.status, query.search, query.page, query.limit);
  }

  @Get(":id")
  findOne(@Param("id", ParseUUIDPipe) id: string) {
    return this.adminUsersService.findOne(id);
  }

  @Patch(":id/status")
  updateStatus(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: UpdateUserStatusDto,
    @Req() request: Request,
  ) {
    if (!request.user) {
      throw new UnauthorizedException("No has iniciado sesión");
    }
    // The id of the logged-in admin: so the service can stop them deactivating themselves
    return this.adminUsersService.updateStatus(id, body.status, request.user.id);
  }
}
