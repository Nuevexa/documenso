import { Button } from '@documenso/ui/primitives/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@documenso/ui/primitives/form/form';
import { Input } from '@documenso/ui/primitives/input';
import { PinInput, PinInputGroup, PinInputSlot } from '@documenso/ui/primitives/pin-input';
import { zodResolver } from '@hookform/resolvers/zod';
import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { Trans } from '@lingui/react/macro';
import { ArrowLeftIcon, Loader2Icon, MailCheckIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useRevalidator, useSearchParams } from 'react-router';
import { match } from 'ts-pattern';
import { z } from 'zod';

export type RecipientEmailGateProps = {
  token: string;
};

export const RecipientEmailGate = ({ token }: RecipientEmailGateProps) => {
  const { _ } = useLingui();
  const [searchParams, setSearchParams] = useSearchParams();

  const linkCode = searchParams.get('code');
  const hasLinkCode = linkCode !== null && /^\d{6}$/.test(linkCode);

  const [step, setStep] = useState<'link' | 'email' | 'code'>(hasLinkCode ? 'link' : 'email');
  const [email, setEmail] = useState('');
  const [isAlreadySent, setIsAlreadySent] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  // React may run effects twice in development; the code is single-use, so verify it only once.
  const hasVerifiedLink = useRef(false);

  useEffect(() => {
    if (!hasLinkCode || !linkCode || hasVerifiedLink.current) {
      return;
    }

    hasVerifiedLink.current = true;

    void postGate('verify', { token, code: linkCode }).then((result) => {
      if (!result.ok) {
        setLinkError(
          result.code === GATE_ERROR_LOCKED
            ? _(LOCKED_MESSAGE)
            : _(msg`This link has expired or was already used. Enter your email to get a new code.`),
        );
        setStep('email');
      }

      // Drop the code from the address bar; the navigation also reloads the page data, which opens
      // the document once the verification cookie is set.
      setSearchParams(
        (params) => {
          params.delete('code');
          return params;
        },
        { replace: true },
      );
    });
  }, []);

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col justify-center px-4">
      <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <MailCheckIcon className="h-6 w-6" />
      </div>

      {match(step)
        .with('link', () => (
          <div className="flex items-center gap-3 text-muted-foreground">
            <Loader2Icon className="h-5 w-5 animate-spin" />
            <Trans>Opening your document...</Trans>
          </div>
        ))
        .with('email', () => (
          <RecipientEmailGateEmailStep
            token={token}
            initialError={linkError}
            onCodeSent={(sentTo, wasAlreadySent) => {
              setEmail(sentTo);
              setIsAlreadySent(wasAlreadySent);
              setLinkError(null);
              setStep('code');
            }}
          />
        ))
        .with('code', () => (
          <RecipientEmailGateCodeStep
            token={token}
            email={email}
            isAlreadySent={isAlreadySent}
            onBack={() => setStep('email')}
          />
        ))
        .exhaustive()}
    </div>
  );
};

type RecipientEmailGateEmailStepProps = {
  token: string;
  initialError: string | null;
  onCodeSent: (email: string, wasAlreadySent: boolean) => void;
};

const RecipientEmailGateEmailStep = ({ token, initialError, onCodeSent }: RecipientEmailGateEmailStepProps) => {
  const { _ } = useLingui();

  const [error, setError] = useState<string | null>(initialError);

  const form = useForm<TEmailFormSchema>({
    resolver: zodResolver(ZEmailFormSchema),
    defaultValues: {
      email: '',
    },
  });

  useEffect(() => {
    const savedEmail = readSavedEmail(token);

    if (savedEmail) {
      form.setValue('email', savedEmail);
    }
  }, [token]);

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

    saveEmail(token, email);
    onCodeSent(email, result.alreadySent);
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
  isAlreadySent: boolean;
  onBack: () => void;
};

const RecipientEmailGateCodeStep = ({ token, email, isAlreadySent, onBack }: RecipientEmailGateCodeStepProps) => {
  const { _ } = useLingui();
  const { revalidate } = useRevalidator();

  const [error, setError] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);
  const [notice, setNotice] = useState<string | null>(
    isAlreadySent ? _(msg`We've already emailed you a code. Check your inbox; it can take a minute to arrive.`) : null,
  );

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

    const result = await postGate('request', { token, email, resend: true });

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

      <p className="mt-2 text-muted-foreground text-sm">
        <Trans>You can also tap "Open document" in that email instead of typing the code.</Trans>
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

const postGate = async (action: 'request' | 'verify', body: Record<string, string | boolean>) => {
  try {
    const response = await fetch(`/api/recipient-email-gate/${action}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'same-origin',
      body: JSON.stringify(body),
    });

    const data: unknown = await response.json().catch(() => null);

    const code = data && typeof data === 'object' && 'code' in data && typeof data.code === 'string' ? data.code : null;
    const alreadySent = Boolean(data && typeof data === 'object' && 'alreadySent' in data && data.alreadySent === true);

    return {
      ok: response.ok,
      status: response.status,
      code,
      alreadySent,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      code: null,
      alreadySent: false,
    };
  }
};

// The address is remembered per signing link only, so it is pre-filled when a mail app's built-in
// browser is closed and the link is opened again.
const savedEmailKey = (token: string) => `nvx-gate-email:${token}`;

const readSavedEmail = (token: string) => {
  try {
    return window.localStorage.getItem(savedEmailKey(token));
  } catch {
    return null;
  }
};

const saveEmail = (token: string, email: string) => {
  try {
    window.localStorage.setItem(savedEmailKey(token), email);
  } catch {
    // Storage can be unavailable (private mode); pre-filling is only a convenience.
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
