import {
  BadRequestException,
  HttpException,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';

import {
  AllExceptionsFilter,
  httpExceptionMessage,
} from './all-exceptions.filter';

describe('httpExceptionMessage', () => {
  it('returns the validation reasons, not "Bad Request Exception"', () => {
    // What ValidationPipe throws for an invalid body.
    const exception = new BadRequestException({
      message: [
        'each value in to must be an email',
        'subject should not be empty',
      ],
      error: 'Bad Request',
      statusCode: 400,
    });

    expect(httpExceptionMessage(exception)).toBe(
      'each value in to must be an email; subject should not be empty',
    );
  });

  it('keeps a plain message as is', () => {
    expect(
      httpExceptionMessage(new NotFoundException('Thread not found')),
    ).toBe('Thread not found');
  });

  it('handles a string response body', () => {
    expect(
      httpExceptionMessage(new HttpException('Gone away', HttpStatus.GONE)),
    ).toBe('Gone away');
  });

  it('words the rate limit for people', () => {
    expect(httpExceptionMessage(new ThrottlerException())).toBe(
      'Too many requests. Wait a minute and try again.',
    );
  });
});

describe('AllExceptionsFilter', () => {
  function run(exception: unknown) {
    const json = jest.fn<void, [{ message: string }]>();
    const status = jest.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status }),
        getRequest: () => ({ method: 'POST', url: '/email/send' }),
      }),
    };
    new AllExceptionsFilter().catch(exception, host as never);
    return { status, body: json.mock.calls[0][0] };
  }

  it('sends the validation reasons with the 400', () => {
    const { status, body } = run(
      new BadRequestException({ message: ['to must be an email'] }),
    );

    expect(status).toHaveBeenCalledWith(400);
    expect(body.message).toBe('to must be an email');
  });

  it('hides the details of unexpected errors', () => {
    const { status, body } = run(new Error('db password is hunter2'));

    expect(status).toHaveBeenCalledWith(500);
    expect(body.message).toBe('Internal server error');
  });
});
