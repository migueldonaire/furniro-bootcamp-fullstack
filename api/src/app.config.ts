import { INestApplication, ValidationPipe, VersioningType } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";
import helmet from "helmet";
import { AllExceptionsFilter } from "./common/all-exceptions.filter";
import { requestLogger } from "./common/request-logger";

// The app configuration, in one place.
// main.ts and the e2e tests both use it, so they behave the same.
export function configureApp(app: INestApplication) {
  app.use(helmet()); // security headers
  app.use(requestLogger); // one console line per request

  // CORS: which websites can call the API from the browser.
  // CORS_ORIGIN can hold several URLs separated by commas (shop and backoffice).
  const origins = (process.env.CORS_ORIGIN ?? "http://localhost:5173,http://localhost:5174").split(
    ",",
  );
  // credentials: the browser may send the session cookies (FUR-179). Only to these exact origins
  app.enableCors({ origin: origins, credentials: true });

  // FUR-202: an HTML form of another website could send the login with someone else's account
  // (login CSRF). A form sends "urlencoded", never JSON, so the API answers 415 to that format.
  // The shop and the backoffice only send JSON (and multipart for the product images)
  app.use((request: Request, response: Response, next: NextFunction) => {
    if (request.is("application/x-www-form-urlencoded")) {
      // The same shape as the other errors (all-exceptions.filter.ts)
      response.status(415).json({
        statusCode: 415,
        message: "La API solo acepta JSON",
        path: request.originalUrl,
        timestamp: new Date().toISOString(),
      });
      return;
    }
    next();
  });

  app.setGlobalPrefix("api"); // every route starts with /api
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: "1" }); // /api/v1/...

  // Validates the DTOs on every route
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true, // 400 if unknown fields arrive
      transform: true,
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter()); // every error with the same shape
}
