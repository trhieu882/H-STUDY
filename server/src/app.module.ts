import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './health/health.module.js';
import { UsersModule } from './users/users.module.js';
import { PracticeMaterialsModule } from './practice-materials/practice-materials.module.js';
import { CartsModule } from './carts/carts.module.js';
import { SubjectsModule } from './subjects/subjects.module.js';
import { ClassesModule } from './classes/classes.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    AuthModule,
    UsersModule,
    PracticeMaterialsModule,
    CartsModule,
    SubjectsModule,
    ClassesModule,
    HealthModule,
  ],
})
export class AppModule {}
