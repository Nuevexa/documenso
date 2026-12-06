import { Plural, Trans } from '@lingui/react/macro';

import { Button, Heading, Img, Section, Text } from '../components';
import { getEmailAssetUrl } from '../utils/asset-url';

export type TemplateAccessAuth2FAProps = {
  documentTitle: string;
  code: string;
  userEmail: string;
  userName: string;
  expiresInMinutes: number;
  assetBaseUrl?: string;
  /**
   * `complete`: the code is needed to finish signing (default).
   * `open`: the code is needed to open the document (recipient email gate).
   */
  purpose?: 'complete' | 'open';
  /**
   * One-tap link that verifies the recipient without typing the code. Lets a signer reading
   * this email in a mail app's built-in browser open the document without switching back.
   */
  actionUrl?: string;
};

export const TemplateAccessAuth2FA = ({
  documentTitle,
  code,
  userName,
  expiresInMinutes,
  assetBaseUrl = 'http://localhost:3002',
  purpose = 'complete',
  actionUrl,
}: TemplateAccessAuth2FAProps) => {
  return (
    <div>
      <Img src={getEmailAssetUrl(assetBaseUrl, 'static/document.png')} alt="Document" className="mx-auto h-12 w-12" />

      <Section className="mt-8">
        <Heading className="text-center font-semibold text-foreground text-lg">
          <Trans>Verification Code Required</Trans>
        </Heading>

        <Text className="mt-2 text-center text-foreground">
          {purpose === 'open' ? (
            <Trans>
              Hi {userName}, enter this code to confirm your email address and open the document "{documentTitle}".
            </Trans>
          ) : (
            <Trans>
              Hi {userName}, you need to enter a verification code to complete the document "{documentTitle}".
            </Trans>
          )}
        </Text>

        <Section className="mt-6 rounded-lg bg-muted p-6 text-center">
          <Text className="mb-2 font-medium text-muted-foreground text-sm">
            <Trans>Your verification code:</Trans>
          </Text>
          <Text className="font-bold text-2xl text-foreground tracking-wider">{code}</Text>
        </Section>

        {actionUrl && (
          <Section className="mt-6 text-center">
            <Button
              className="inline-flex items-center justify-center rounded-lg bg-primary px-6 py-3 text-center font-medium text-base text-primary-foreground no-underline"
              href={actionUrl}
            >
              <Trans>Open document</Trans>
            </Button>
          </Section>
        )}

        <Text className="mt-4 text-center text-muted-foreground text-sm">
          <Plural
            value={expiresInMinutes}
            one="This code will expire in # minute."
            other="This code will expire in # minutes."
          />
        </Text>

        <Text className="mt-4 text-center text-muted-foreground text-sm">
          <Trans>If you didn't request this verification code, you can safely ignore this email.</Trans>
        </Text>
      </Section>
    </div>
  );
};
