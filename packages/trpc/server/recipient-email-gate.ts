import { assertRecipientEmailGatePassed } from '@documenso/lib/server-only/recipient-email-gate/recipient-email-gate';

type RecipientEmailGateTrpcContext = {
  req: Request;
  user: { email: string } | null;
};

export const assertRecipientEmailGateForTrpc = async (ctx: RecipientEmailGateTrpcContext, token: string) => {
  await assertRecipientEmailGatePassed({
    token,
    cookieHeader: ctx.req.headers.get('cookie'),
    userEmail: ctx.user?.email,
  });
};
