import { getOptionalSession } from '@documenso/auth/server/lib/utils/get-session';
import { isRecipientEmailGatePassed } from '@documenso/lib/server-only/recipient-email-gate/recipient-email-gate';
import type { Context } from 'hono';

import type { HonoEnv } from '../router';

export const isRecipientEmailGatePassedForRequest = async (c: Context<HonoEnv>, token: string) => {
  const { user } = await getOptionalSession(c);

  return await isRecipientEmailGatePassed({
    token,
    cookieHeader: c.req.header('cookie'),
    userEmail: user?.email,
  });
};
