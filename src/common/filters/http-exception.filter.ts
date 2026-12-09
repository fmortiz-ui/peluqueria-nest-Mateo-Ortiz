import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse();
    const status = exception instanceof HttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    const payload = exception instanceof HttpException
      ? exception.getResponse()
      : null;

    const message = typeof payload === 'string'
      ? payload
      : (payload as { message?: string | string[] })?.message ?? 'No se pudo procesar la solicitud';

    response.status(status).json({
      success: false,
      message: 'No se pudo procesar la solicitud',
      error: {
        code: status >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR',
        details: Array.isArray(message) ? message : [message],
      },
    });
  }
}
