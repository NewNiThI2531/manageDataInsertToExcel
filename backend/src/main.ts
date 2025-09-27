// backend/src/main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // เปิด CORS ให้เรียกจาก React ได้
  app.enableCors({
    origin: true,              // อนุญาตทุก origin (dev ง่ายสุด)
    credentials: true,
  });

  await app.listen(4000);      // ย้าย backend ไปพอร์ต 4000
  console.log('API running at http://localhost:4000');
}
bootstrap();
