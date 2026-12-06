import { AppError, AppErrorCode } from '@documenso/lib/errors/app-error';
import { assertRateLimit } from '@documenso/lib/server-only/rate-limit/rate-limit-middleware';
import {
  recipientEmailGateRequestRateLimit,
  recipientEmailGateVerifyRateLimit,
} from '@documenso/lib/server-only/rate-limit/rate-limits';
import {
  RECIPIENT_EMAIL_GATE_ERROR,
  requestRecipientEmailGateCode,
  verifyRecipientEmailGateCode,
} from '@documenso/lib/server-only/recipient-email-gate/recipient-email-gate-code';
import { sValidator } from '@hono/standard-validator';
import type { Context } from 'hono';
import { Hono } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { match } from 'ts-pattern';
import { z } from 'zod';

import type { HonoEnv } from '../../router';

const ZRequestCodeBodySchema = z.object({
  token: z.string().min(1),
  email: z.string().trim().email().max(320),
  resend: z.boolean().optional(),
});

const ZVerifyCodeBodySchema = z.object({
  token: z.string().min(1),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/),
});

const handleError = (c: Context<HonoEnv>, err: unknown) => {
  const error = AppError.parseError(err);

  const status: ContentfulStatusCode = match(error.code)
    .with(AppErrorCode.TOO_MANY_REQUESTS, RECIPIENT_EMAIL_GATE_ERROR.LOCKED, () => 429 as const)
    .with(AppErrorCode.NOT_FOUND, () => 404 as const)
    .with(
      AppErrorCode.UNAUTHORIZED,
      AppErrorCode.TWO_FACTOR_AUTH_FAILED,
      RECIPIENT_EMAIL_GATE_ERROR.NEW_CODE_REQUIRED,
      () => 401 as const,
    )
    .with(AppErrorCode.INVALID_REQUEST, () => 400 as const)
    .otherwise(() => 500 as const);

  if (status === 500) {
    c.get('logger').error({ err }, 'recipient-email-gate.error');
  }

  for (const [key, value] of Object.entries(error.headers ?? {})) {
    c.header(key, value);
  }

  return c.json(
    {
      code: error.code,
      message: status === 500 ? 'Something went wrong. Please try again.' : error.message,
    },
    status,
  );
};

export const recipientEmailGateRoute = new Hono<HonoEnv>()
  .post('/request', sValidator('json', ZRequestCodeBodySchema), async (c) => {
    const { token, email, resend } = c.req.valid('json');

    const { requestMetadata } = c.get('context');

    try {
      assertRateLimit(
        await recipientEmailGateRequestRateLimit.check({
          ip: requestMetadata.ipAddress ?? 'unknown',
          identifier: token,
        }),
      );

      const { expiresAt, alreadySent } = await requestRecipientEmailGateCode({
        token,
        email,
        resend,
        requestMetadata,
      });

      return c.json({
        success: true,
        alreadySent,
        expiresAt: expiresAt.toISOString(),
      });
    } catch (err) {
      return handleError(c, err);
    }
  })
  .post('/verify', sValidator('json', ZVerifyCodeBodySchema), async (c) => {
    const { token, code } = c.req.valid('json');

    const { requestMetadata } = c.get('context');

    try {
      assertRateLimit(
        await recipientEmailGateVerifyRateLimit.check({
          ip: requestMetadata.ipAddress ?? 'unknown',
          identifier: token,
        }),
      );

      const { cookie } = await verifyRecipientEmailGateCode({
        token,
        code,
        requestMetadata,
      });

      c.header('Set-Cookie', cookie, { append: true });

      return c.json({
        success: true,
      });
    } catch (err) {
      return handleError(c, err);
    }
  });
