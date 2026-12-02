import { Module } from "@nestjs/common";
import { AdminUsersController } from "./admin-users.controller";
import { AdminUsersService } from "./admin-users.service";
import { UsersService } from "./users.service";

// AuthModule imports this module, so it can't be imported back. The guards still work:
// JwtService is global and UsersService lives here.
@Module({
  controllers: [AdminUsersController],
  providers: [UsersService, AdminUsersService],
  exports: [UsersService],
})
export class UsersModule {}
