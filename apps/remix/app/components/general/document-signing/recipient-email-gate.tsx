import { Button } from '@documenso/ui/primitives/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@documenso/ui/primitives/form/form';
import { Input } from '@documenso/ui/primitives/input';
import { PinInput, PinInputGroup, PinInputSlot } from '@documenso/ui/primitives/pin-input';
import { zodResolver } from '@hookform/resolvers/zod';
import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { Trans } from '@lingui/react/macro';
import { ArrowLeftIcon, MailCheckIcon } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useRevalidator } from 'react-router';
import { match } from 'ts-pattern';
import { z } from 'zod';

export type RecipientEmailGateProps = {
  token: string;
};

export const RecipientEmailGate = ({ token }: RecipientEmailGateProps) => {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col justify-center px-4">
      <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <MailCheckIcon className="h-6 w-6" />
      </div>

      {step === 'email' ? (
        <RecipientEmailGateEmailStep
          token={token}
          onCodeSent={(sentTo) => {
            setEmail(sentTo);
            setStep('code');
          }}
        />
      ) : (
        <RecipientEmailGateCodeStep token={token} email={email} onBack={() => setStep('email')} />
      )}
    </div>
  );
};

type RecipientEmailGateEmailStepProps = {
  token: string;
  onCodeSent: (email: string) => void;
};

const RecipientEmailGateEmailStep = ({ token, onCodeSent }: RecipientEmailGateEmailStepProps) => {
  const { _ } = useLingui();

  const [error, setError] = useState<string | null>(null);

  const form = useForm<TEmailFormSchema>({
    resolver: zodResolver(ZEmailFormSchema),
    defaultValues: {
      email: '',
    },
  });

  const onSubmit = async ({ email }: TEmailFormSchema) => {
    setError(null);

    const result = await postGate('request', { token, email });

    if (!result.ok) {
      setError(
        match(result)
          .with({ code: GATE_ERROR_LOCKED }, () => _(LOCKED_MESSAGE))
          .with({ status: 401 }, () => _(msg`That email address doesn't match the one this document was sent to.`))
          .with({ status: 429 }, () => _(msg`Too many attempts. Please wait a few minutes and try again.`))
          .otherwise(() => _(msg`We couldn't send a code right now. Please try again.`)),
      );

      return;
    }

    onCodeSent(email);
  };

  return (
    <>
      <h1 className="font-semibold text-2xl">
        <Trans>Confirm it's you</Trans>
      </h1>

      <p className="mt-2 text-muted-foreground text-sm">
        <Trans>Enter the email address this document was sent to. We'll email you a code to open it.</Trans>
      </p>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-6">
          <fieldset className="flex flex-col gap-4" disabled={form.formState.isSubmitting}>
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Trans>Email address</Trans>
                  </FormLabel>
                  <FormControl>
                    <Input type="email" autoComplete="email" autoFocus {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {error && <p className="text-destructive text-sm">{error}</p>}

            <Button type="submit" loading={form.formState.isSubmitting}>
              <Trans>Send code</Trans>
            </Button>
          </fieldset>
        </form>
      </Form>
    </>
  );
};

type RecipientEmailGateCodeStepProps = {
  token: string;
  email: string;
  onBack: () => void;
};

const RecipientEmailGateCodeStep = ({ token, email, onBack }: RecipientEmailGateCodeStepProps) => {
  const { _ } = useLingui();
  const { revalidate } = useRevalidator();

  const [error, setError] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const form = useForm<TCodeFormSchema>({
    resolver: zodResolver(ZCodeFormSchema),
    defaultValues: {
      code: '',
    },
  });

  const onSubmit = async ({ code }: TCodeFormSchema) => {
    setError(null);
    setNotice(null);

    const result = await postGate('verify', { token, code });

    if (!result.ok) {
      setError(
        match(result)
          .with({ code: GATE_ERROR_LOCKED }, () => _(LOCKED_MESSAGE))
          .with({ code: GATE_ERROR_NEW_CODE_REQUIRED }, () =>
            _(msg`This code has expired or can no longer be used. Select "Resend code" to get a new one.`),
          )
          .with({ status: 429 }, () => _(msg`Too many attempts. Please wait a few minutes and try again.`))
          .otherwise(() => _(msg`That code is incorrect. Please try again.`)),
      );

      form.setValue('code', '');

      return;
    }

    await revalidate();
  };

  const onResend = async () => {
    setIsResending(true);
    setError(null);

    const result = await postGate('request', { token, email });

    setIsResending(false);

    if (!result.ok) {
      setError(
        result.code === GATE_ERROR_LOCKED
          ? _(LOCKED_MESSAGE)
          : _(msg`We couldn't send a new code. Please try again in a few minutes.`),
      );

      return;
    }

    setNotice(_(msg`A new code is on its way.`));
  };

  return (
    <>
      <h1 className="font-semibold text-2xl">
        <Trans>Check your email</Trans>
      </h1>

      <p className="mt-2 text-muted-foreground text-sm">
        <Trans>
          We sent a 6-digit code to <span className="font-medium text-foreground">{email}</span>. It expires in 5
          minutes.
        </Trans>
      </p>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-6">
          <fieldset className="flex flex-col gap-4" disabled={form.formState.isSubmitting}>
            <FormField
              control={form.control}
              name="code"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <PinInput
                      {...field}
                      maxLength={6}
                      autoFocus
                      inputMode="numeric"
                      pattern="^\d+$"
                      aria-label={_(msg`Verification code`)}
                      containerClassName="h-12 justify-center"
                    >
                      <PinInputGroup>
                        <PinInputSlot className="h-12 w-12 text-lg" index={0} />
                        <PinInputSlot className="h-12 w-12 text-lg" index={1} />
                        <PinInputSlot className="h-12 w-12 text-lg" index={2} />
                        <PinInputSlot className="h-12 w-12 text-lg" index={3} />
                        <PinInputSlot className="h-12 w-12 text-lg" index={4} />
                        <PinInputSlot className="h-12 w-12 text-lg" index={5} />
                      </PinInputGroup>
                    </PinInput>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {error && <p className="text-center text-destructive text-sm">{error}</p>}
            {notice && <p className="text-center text-muted-foreground text-sm">{notice}</p>}

            <Button type="submit" loading={form.formState.isSubmitting}>
              <Trans>Open document</Trans>
            </Button>

            <div className="flex items-center justify-between text-sm">
              <Button type="button" variant="ghost" size="sm" onClick={onBack}>
                <ArrowLeftIcon className="mr-1 h-4 w-4" />
                <Trans>Change email</Trans>
              </Button>

              <Button type="button" variant="link" size="sm" loading={isResending} onClick={onResend}>
                <Trans>Resend code</Trans>
              </Button>
            </div>
          </fieldset>
        </form>
      </Form>
    </>
  );
};

const postGate = async (action: 'request' | 'verify', body: Record<string, string>) => {
  try {
    const response = await fetch(`/api/recipient-email-gate/${action}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'same-origin',
      body: JSON.stringify(body),
    });

    const data: unknown = response.ok ? null : await response.json().catch(() => null);

    const code = data && typeof data === 'object' && 'code' in data && typeof data.code === 'string' ? data.code : null;

    return {
      ok: response.ok,
      status: response.status,
      code,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      code: null,
    };
  }
};

// Must match RECIPIENT_EMAIL_GATE_ERROR in packages/lib (kept here so the page does not import server code).
const GATE_ERROR_LOCKED = 'RECIPIENT_EMAIL_GATE_LOCKED';
const GATE_ERROR_NEW_CODE_REQUIRED = 'RECIPIENT_EMAIL_GATE_NEW_CODE_REQUIRED';

const LOCKED_MESSAGE = msg`Too many incorrect codes. For your security this link is locked for 24 hours. Please contact the sender if you need help.`;

const ZEmailFormSchema = z.object({
  email: z.string().trim().email({ message: 'Please enter a valid email address' }),
});

const ZCodeFormSchema = z.object({
  code: z.string().regex(/^\d{6}$/, { message: 'Enter the 6-digit code' }),
});

type TEmailFormSchema = z.infer<typeof ZEmailFormSchema>;
type TCodeFormSchema = z.infer<typeof ZCodeFormSchema>;
