import { AccessAuth2FAEmailTemplate } from '@documenso/email/templates/access-auth-2fa';
import { prisma } from '@documenso/prisma';
import { msg } from '@lingui/core/macro';
import { createElement } from 'react';

import { getI18nInstance } from '../../client-only/providers/i18n-server';
import { NEXT_PUBLIC_WEBAPP_URL } from '../../constants/app';
import { AppError, AppErrorCode } from '../../errors/app-error';
import { DOCUMENT_AUDIT_LOG_TYPE } from '../../types/document-audit-logs';
import type { RequestMetadata } from '../../universal/extract-request-metadata';
import { createDocumentAuditLogData } from '../../utils/document-audit-logs';
import { renderEmailWithI18N } from '../../utils/render-email-with-i18n';
import { generateTwoFactorTokenFromEmail } from '../2fa/email/generate-2fa-token-from-email';
import { validateTwoFactorTokenFromEmail } from '../2fa/email/validate-2fa-token-from-email';
import { getEmailContext } from '../email/get-email-context';
import {
  buildRecipientEmailGateCookie,
  getRecipientEmailGateRecipient,
  isRecipientEmailGateEnabled,
  normaliseGateEmail,
  RECIPIENT_EMAIL_GATE_CODE_EXPIRATION_MINUTES,
  type RecipientEmailGateRecipient,
} from './recipient-email-gate';

// Codes are HOTP values over 30 second steps, so 10 steps keeps a code valid for 5 minutes.
const CODE_PERIOD_MS = 30_000;
const CODE_WINDOW = (RECIPIENT_EMAIL_GATE_CODE_EXPIRATION_MINUTES * 60_000) / CODE_PERIOD_MS;

// The gate code is derived from a different identity than the completion 2FA code, so one
// can never be used in place of the other.
const toGateIdentityEmail = (recipient: RecipientEmailGateRecipient) => `gate:${normaliseGateEmail(recipient.email)}`;

const getGateRecipientOrThrow = async (token: string) => {
  if (!isRecipientEmailGateEnabled()) {
    throw new AppError(AppErrorCode.INVALID_REQUEST, {
      message: 'Email verification is not enabled',
    });
  }

  const recipient = await getRecipientEmailGateRecipient(token);

  if (!recipient) {
    throw new AppError(AppErrorCode.NOT_FOUND, {
      message: 'Document not found',
    });
  }

  return recipient;
};

const toAuditRecipientData = (recipient: RecipientEmailGateRecipient) => ({
  recipientId: recipient.id,
  recipientName: recipient.name,
  recipientEmail: recipient.email,
});

export type RequestRecipientEmailGateCodeOptions = {
  token: string;
  email: string;
  requestMetadata?: RequestMetadata;
};

/**
 * Checks the typed email against the recipient and, if it matches, emails them a code.
 *
 * A mismatch is logged and rejected with a generic error so the page never reveals who
 * the document was sent to.
 */
export const requestRecipientEmailGateCode = async ({
  token,
  email,
  requestMetadata,
}: RequestRecipientEmailGateCodeOptions) => {
  const recipient = await getGateRecipientOrThrow(token);

  if (normaliseGateEmail(email) !== normaliseGateEmail(recipient.email)) {
    await prisma.documentAuditLog.create({
      data: createDocumentAuditLogData({
        type: DOCUMENT_AUDIT_LOG_TYPE.RECIPIENT_EMAIL_GATE_EMAIL_MISMATCH,
        envelopeId: recipient.envelopeId,
        requestMetadata,
        data: {
          ...toAuditRecipientData(recipient),
          enteredEmail: email.trim().slice(0, 320),
        },
      }),
    });

    throw new AppError(AppErrorCode.UNAUTHORIZED, {
      message: 'This email address does not match the one this document was sent to',
    });
  }

  const envelope = await prisma.envelope.findFirstOrThrow({
    where: {
      id: recipient.envelopeId,
    },
    select: {
      id: true,
      title: true,
      teamId: true,
      documentMeta: true,
    },
  });

  const code = await generateTwoFactorTokenFromEmail({
    envelopeId: envelope.id,
    email: toGateIdentityEmail(recipient),
    period: CODE_PERIOD_MS,
  });

  const { branding, emailLanguage, senderEmail, replyToEmail, emailTransport } = await getEmailContext({
    emailType: 'RECIPIENT',
    source: {
      type: 'team',
      teamId: envelope.teamId,
    },
    meta: envelope.documentMeta,
  });

  const i18n = await getI18nInstance(emailLanguage);

  const template = createElement(AccessAuth2FAEmailTemplate, {
    documentTitle: envelope.title,
    userName: recipient.name || recipient.email,
    userEmail: recipient.email,
    code,
    expiresInMinutes: RECIPIENT_EMAIL_GATE_CODE_EXPIRATION_MINUTES,
    assetBaseUrl: NEXT_PUBLIC_WEBAPP_URL(),
    purpose: 'open',
  });

  const [html, text] = await Promise.all([
    renderEmailWithI18N(template, { lang: emailLanguage, branding }),
    renderEmailWithI18N(template, { lang: emailLanguage, branding, plainText: true }),
  ]);

  await emailTransport.sendMail({
    to: {
      address: recipient.email,
      name: recipient.name,
    },
    from: senderEmail,
    replyTo: replyToEmail,
    subject: i18n._(msg`Your verification code for "${envelope.title}"`),
    html,
    text,
  });

  await prisma.documentAuditLog.create({
    data: createDocumentAuditLogData({
      type: DOCUMENT_AUDIT_LOG_TYPE.RECIPIENT_EMAIL_GATE_CODE_REQUESTED,
      envelopeId: envelope.id,
      requestMetadata,
      data: toAuditRecipientData(recipient),
    }),
  });

  return {
    expiresAt: new Date(Date.now() + RECIPIENT_EMAIL_GATE_CODE_EXPIRATION_MINUTES * 60_000),
  };
};

export type VerifyRecipientEmailGateCodeOptions = {
  token: string;
  code: string;
  requestMetadata?: RequestMetadata;
};

/**
 * Verifies the emailed code and returns the Set-Cookie value that lets the recipient in.
 */
export const verifyRecipientEmailGateCode = async ({
  token,
  code,
  requestMetadata,
}: VerifyRecipientEmailGateCodeOptions) => {
  const recipient = await getGateRecipientOrThrow(token);

  const isValid = await validateTwoFactorTokenFromEmail({
    envelopeId: recipient.envelopeId,
    email: toGateIdentityEmail(recipient),
    code: code.trim(),
    period: CODE_PERIOD_MS,
    window: CODE_WINDOW,
  });

  if (!isValid) {
    await prisma.documentAuditLog.create({
      data: createDocumentAuditLogData({
        type: DOCUMENT_AUDIT_LOG_TYPE.RECIPIENT_EMAIL_GATE_CODE_FAILED,
        envelopeId: recipient.envelopeId,
        requestMetadata,
        data: toAuditRecipientData(recipient),
      }),
    });

    throw new AppError(AppErrorCode.TWO_FACTOR_AUTH_FAILED, {
      message: 'The code is incorrect or has expired',
    });
  }

  await prisma.documentAuditLog.create({
    data: createDocumentAuditLogData({
      type: DOCUMENT_AUDIT_LOG_TYPE.RECIPIENT_EMAIL_GATE_VERIFIED,
      envelopeId: recipient.envelopeId,
      requestMetadata,
      data: toAuditRecipientData(recipient),
    }),
  });

  return {
    cookie: buildRecipientEmailGateCookie(recipient),
  };
};
