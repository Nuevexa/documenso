import { NUEVEXA_SOURCE_REQUEST_EMAIL } from '@documenso/lib/constants/app';
import { cn } from '@documenso/ui/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@documenso/ui/primitives/dialog';
import { Trans } from '@lingui/react/macro';

export type LicenceSourceNoticeProps = {
  className?: string;
};

/**
 * AGPL-3.0 notice for signers of this modified Documenso. Rendered regardless of the team's
 * `hidePoweredBy` setting so the licence notice and source offer cannot be switched off.
 */
export const LicenceSourceNotice = ({ className }: LicenceSourceNoticeProps) => {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className={cn(
            'cursor-pointer rounded bg-primary px-2 py-1 font-medium text-primary-foreground text-xs opacity-60 hover:opacity-100',
            className,
          )}
        >
          <Trans>Licence & source</Trans>
        </button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            <Trans>Licence & source</Trans>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-2 text-muted-foreground text-sm">
          <p>
            <Trans>Nuevexa Sign is built on Documenso, licensed under the GNU AGPL-3.0.</Trans>
          </p>
          <p>
            <Trans>The source code for this version is available on request:</Trans>{' '}
            <a
              href={`mailto:${NUEVEXA_SOURCE_REQUEST_EMAIL}`}
              className="font-medium text-foreground underline underline-offset-4"
            >
              {NUEVEXA_SOURCE_REQUEST_EMAIL}
            </a>
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};
