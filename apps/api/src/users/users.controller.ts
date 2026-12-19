import { Controller, Get, Param } from '@nestjs/common';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get(':handle')
  profile(@Param('handle') handle: string) {
    return this.users.getProfile(handle);
  }
}
