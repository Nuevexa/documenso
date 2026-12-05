import { prisma } from '@documenso/prisma';
import { hmac } from '@noble/hashes/hmac';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex } from '@noble/hashes/utils';
import { EnvelopeType } from '@prisma/client';

import { DOCUMENSO_ENCRYPTION_KEY } from '../../constants/crypto';
import { AppError, AppErrorCode } from '../../errors/app-error';
import { env } from '../../utils/env';

/**
 * Nuevexa recipient email gate.
 *
 * When enabled, a recipient who opens a signing link must first type the email
 * address the document was sent to and then enter a one-time code emailed to
 * that address. Until then the signing page, the document files and every
 * token-based signing action are refused.
 *
 * Passing the gate sets a signed, HttpOnly cookie scoped to that recipient.
 */

export const RECIPIENT_EMAIL_GATE_COOKIE_PREFIX = 'nvx_rg_';

export const RECIPIENT_EMAIL_GATE_SESSION_HOURS = 12;

export const RECIPIENT_EMAIL_GATE_CODE_EXPIRATION_MINUTES = 5;

export const isRecipientEmailGateEnabled = () => env('NEXT_PRIVATE_RECIPIENT_EMAIL_GATE') === 'true';

export type RecipientEmailGateRecipient = {
  id: number;
  token: string;
  email: string;
  name: string;
  envelopeId: string;
};

export const normaliseGateEmail = (email: string) => email.trim().toLowerCase();

/**
 * Find the recipient that a signing token belongs to, if the gate applies to it.
 *
 * The gate only applies to recipients of real documents (not templates or QR share
 * tokens) who have an email address.
 */
export const getRecipientEmailGateRecipient = async (token: string): Promise<RecipientEmailGateRecipient | null> => {
  if (!token || token.startsWith('qr_')) {
    return null;
  }

  const recipient = await prisma.recipient.findFirst({
    where: {
      token,
      envelope: {
        type: EnvelopeType.DOCUMENT,
      },
    },
    select: {
      id: true,
      token: true,
      email: true,
      name: true,
      envelopeId: true,
    },
  });

  if (!recipient || !recipient.email.trim()) {
    return null;
  }

  return recipient;
};

export const getRecipientEmailGateCookieName = (recipientId: number) =>
  `${RECIPIENT_EMAIL_GATE_COOKIE_PREFIX}${recipientId}`;

const signGateValue = (recipient: RecipientEmailGateRecipient, expiresAt: number) => {
  if (!DOCUMENSO_ENCRYPTION_KEY) {
    throw new Error('Missing NEXT_PRIVATE_ENCRYPTION_KEY');
  }

  const payload = `recipient-email-gate|v1|${recipient.id}|${recipient.token}|${normaliseGateEmail(recipient.email)}|${expiresAt}`;

  return bytesToHex(hmac(sha256, DOCUMENSO_ENCRYPTION_KEY, payload));
};

const timingSafeEqualHex = (a: string, b: string) => {
  if (a.length !== b.length) {
    return false;
  }

  let diff = 0;

  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return diff === 0;
};

/**
 * Build the Set-Cookie header value given to a recipient once they pass the gate.
 */
export const buildRecipientEmailGateCookie = (recipient: RecipientEmailGateRecipient) => {
  const maxAgeSeconds = RECIPIENT_EMAIL_GATE_SESSION_HOURS * 60 * 60;
  const expiresAt = Date.now() + maxAgeSeconds * 1000;

  const value = `${expiresAt}.${signGateValue(recipient, expiresAt)}`;

  const isSecure = (env('NEXT_PUBLIC_WEBAPP_URL') ?? '').startsWith('https://');

  return [
    `${getRecipientEmailGateCookieName(recipient.id)}=${value}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
    isSecure ? 'Secure' : null,
  ]
    .filter(Boolean)
    .join('; ');
};

const readCookie = (cookieHeader: string | null | undefined, name: string) => {
  if (!cookieHeader) {
    return null;
  }

  for (const part of cookieHeader.split(';')) {
    const [rawKey, ...rest] = part.split('=');

    if (rawKey?.trim() === name) {
      return rest.join('=').trim();
    }
  }

  return null;
};

export const hasValidRecipientEmailGateCookie = (
  recipient: RecipientEmailGateRecipient,
  cookieHeader: string | null | undefined,
) => {
  const value = readCookie(cookieHeader, getRecipientEmailGateCookieName(recipient.id));

  if (!value) {
    return false;
  }

  const [rawExpiresAt, signature] = value.split('.');

  const expiresAt = Number(rawExpiresAt);

  if (!signature || !Number.isFinite(expiresAt) || expiresAt < Date.now()) {
    return false;
  }

  return timingSafeEqualHex(signature, signGateValue(recipient, expiresAt));
};

export type IsRecipientEmailGatePassedOptions = {
  token: string;
  cookieHeader: string | null | undefined;
  /**
   * The email of the signed-in user, if any. A signed-in user whose email matches
   * the recipient has already proven they own the address.
   */
  userEmail?: string | null;
};

/**
 * Returns true when the request may use this signing token.
 */
export const isRecipientEmailGatePassed = async ({
  token,
  cookieHeader,
  userEmail,
}: IsRecipientEmailGatePassedOptions) => {
  if (!isRecipientEmailGateEnabled()) {
    return true;
  }

  const recipient = await getRecipientEmailGateRecipient(token);

  if (!recipient) {
    return true;
  }

  if (userEmail && normaliseGateEmail(userEmail) === normaliseGateEmail(recipient.email)) {
    return true;
  }

  return hasValidRecipientEmailGateCookie(recipient, cookieHeader);
};

/**
 * Throws when the request has not passed the recipient email gate for this token.
 */
export const assertRecipientEmailGatePassed = async (options: IsRecipientEmailGatePassedOptions) => {
  const isPassed = await isRecipientEmailGatePassed(options);

  if (!isPassed) {
    throw new AppError(AppErrorCode.UNAUTHORIZED, {
      message: 'Email verification is required before this document can be used',
    });
  }
};
