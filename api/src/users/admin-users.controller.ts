import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { AdminGuard } from "../auth/admin.guard";
import { AuthGuard } from "../auth/auth.guard";
import { AdminUsersService } from "./admin-users.service";
import { ListAdminUsersQueryDto } from "./dto/list-admin-users-query.dto";

@UseGuards(AuthGuard, AdminGuard)
@ApiBearerAuth()
@ApiTags("admin-users")
@Controller("admin/users")
export class AdminUsersController {
  constructor(private readonly adminUsersService: AdminUsersService) {}

  @Get()
  findAll(@Query() query: ListAdminUsersQueryDto) {
    return this.adminUsersService.findAll(query.status, query.search);
  }
}
