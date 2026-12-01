import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { AddCartItemDto } from './dto/add-cart-item.dto.js';
import { CartsService } from './carts.service.js';

@Controller('cart')
@UseGuards(AuthGuard)
export class CartsController {
  constructor(private readonly cartsService: CartsService) {}

  @Get()
  getCart(@CurrentUser() user: AuthenticatedUser) {
    return this.cartsService.getCart(user.id);
  }

  @Post('items')
  addItem(@CurrentUser() user: AuthenticatedUser, @Body() dto: AddCartItemDto) {
    return this.cartsService.addItem(user.id, dto.practiceMaterialId);
  }

  @Delete('items/:practiceMaterialId')
  removeItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('practiceMaterialId', new ParseUUIDPipe())
    practiceMaterialId: string,
  ) {
    return this.cartsService.removeItem(user.id, practiceMaterialId);
  }
}
