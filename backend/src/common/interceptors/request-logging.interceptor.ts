import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor
} from "@nestjs/common";
import { Observable, tap } from "rxjs";

@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger("HttpRequest");

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<Request & { method: string; url: string }>();
    const response = http.getResponse<{ statusCode: number }>();

    const method = request.method;
    const url = request.url;
    const startedAt = Date.now();

    this.logger.log(`${method} ${url} started`);

    return next.handle().pipe(
      tap({
        next: () => {
          const durationMs = Date.now() - startedAt;
          this.logger.log(`${method} ${url} completed ${response.statusCode} in ${durationMs}ms`);
        },
        error: (error: unknown) => {
          const durationMs = Date.now() - startedAt;
          const message = error instanceof Error ? error.message : "unknown error";
          this.logger.error(`${method} ${url} failed in ${durationMs}ms (${message})`);
        }
      })
    );
  }
}
