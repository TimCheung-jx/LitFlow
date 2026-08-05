import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

const PORT = process.env.PORT ?? 3000;

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix("api/v1");
  app.enableCors();
  await app.listen(PORT);
  // eslint-disable-next-line no-console
  console.log(`LitFlow API 运行于 http://localhost:${PORT}/api/v1`);
}

void bootstrap();
