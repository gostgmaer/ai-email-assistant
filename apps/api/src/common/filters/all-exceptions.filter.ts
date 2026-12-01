import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';

import { Request, Response } from 'express';

/**
 * The message people see for an HttpException. `exception.message` alone
 * is the generic class text for ValidationPipe errors ("Bad Request
 * Exception") — the per-field reasons live in the response body — and the
 * throttler's text is developer wording.
 */
export function httpExceptionMessage(exception: HttpException): string {
  if (exception.getStatus() === Number(HttpStatus.TOO_MANY_REQUESTS)) {
    return 'Too many requests. Wait a minute and try again.';
  }
  const body = exception.getResponse();
  if (typeof body === 'string') {
    return body;
  }
  const bodyMessage = (body as { message?: unknown } | null)?.message;
  if (typeof bodyMessage === 'string' && bodyMessage) {
    return bodyMessage;
  }
  if (Array.isArray(bodyMessage) && bodyMessage.length) {
    return bodyMessage.map(String).join('; ');
  }
  return exception.message;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();

    const response = ctx.getResponse<Response>();

    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? httpExceptionMessage(exception)
        : 'Internal server error';

    if (!(exception instanceof HttpException)) {
      // As an object, not (message, stack): nestjs-pino drops a second
      // string argument unless it looks like a stack trace, so anything
      // thrown that isn't a plain Error was logged with no cause at all.
      this.logger.error(
        { err: exception },
        `Unhandled exception on ${request.method} ${request.url}`,
      );
    }

    response.status(status).json({
      success: false,

      statusCode: status,

      path: request.url,

      method: request.method,

      timestamp: new Date().toISOString(),

      message,
    });
  }
}
