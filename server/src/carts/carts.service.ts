import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ContentStatus,
  MaterialPriceType,
  StoredFileStatus,
} from '@prisma/client';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class CartsService {
  constructor(private readonly prisma: PrismaService) {}

  async getCart(userId: string) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            practiceMaterial: {
              select: {
                id: true,
                title: true,
                subject: true,
                priceType: true,
                priceVnd: true,
                status: true,
                storedFile: { select: { status: true } },
              },
            },
          },
          orderBy: { addedAt: 'desc' },
        },
      },
    });

    if (!cart) {
      return { items: [], totalVnd: 0 };
    }

    const items = cart.items
      .filter(
        (item) =>
          item.practiceMaterial.status === ContentStatus.PUBLISHED &&
          item.practiceMaterial.storedFile.status === StoredFileStatus.READY,
      )
      .map((item) => ({
        id: item.id,
        practiceMaterialId: item.practiceMaterialId,
        title: item.practiceMaterial.title,
        subject: item.practiceMaterial.subject,
        priceSnapshotVnd: item.priceSnapshotVnd,
        addedAt: item.addedAt,
      }));

    return {
      items,
      totalVnd: items.reduce((total, item) => total + item.priceSnapshotVnd, 0),
    };
  }

  async addItem(userId: string, practiceMaterialId: string) {
    const material = await this.prisma.practiceMaterial.findFirst({
      where: {
        id: practiceMaterialId,
        status: ContentStatus.PUBLISHED,
        storedFile: { status: StoredFileStatus.READY },
      },
      select: { id: true, priceType: true, priceVnd: true },
    });

    if (!material) {
      throw new NotFoundException('Practice material was not found');
    }
    if (
      material.priceType !== MaterialPriceType.PAID ||
      material.priceVnd === null
    ) {
      throw new BadRequestException(
        'Free materials do not need to be added to the cart',
      );
    }

    const cart = await this.prisma.cart.upsert({
      where: { userId },
      create: { userId },
      update: {},
      select: { id: true },
    });

    return this.prisma.cartItem.upsert({
      where: {
        cartId_practiceMaterialId: {
          cartId: cart.id,
          practiceMaterialId,
        },
      },
      create: {
        cartId: cart.id,
        practiceMaterialId,
        priceSnapshotVnd: material.priceVnd,
      },
      update: { priceSnapshotVnd: material.priceVnd },
      select: {
        id: true,
        practiceMaterialId: true,
        priceSnapshotVnd: true,
        addedAt: true,
      },
    });
  }

  async removeItem(userId: string, practiceMaterialId: string) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!cart) {
      throw new NotFoundException('Cart item was not found');
    }

    const result = await this.prisma.cartItem.deleteMany({
      where: { cartId: cart.id, practiceMaterialId },
    });
    if (result.count === 0) {
      throw new NotFoundException('Cart item was not found');
    }

    return { removed: true };
  }
}
