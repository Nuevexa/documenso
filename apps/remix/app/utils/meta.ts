import { i18n, type MessageDescriptor } from '@lingui/core';

const APP_NAME = 'Nuevexa Sign';

export const appMetaTags = (title?: MessageDescriptor) => {
  const description = 'Review and sign documents from Nuevexa securely.';

  return [
    {
      title: title ? `${i18n._(title)} - ${APP_NAME}` : APP_NAME,
    },
    {
      name: 'description',
      content: description,
    },
    {
      name: 'author',
      content: 'Nuevexa',
    },
    {
      // Signing pages are private and should never appear in search results.
      name: 'robots',
      content: 'noindex, nofollow',
    },
    {
      property: 'og:title',
      content: APP_NAME,
    },
    {
      property: 'og:description',
      content: description,
    },
    {
      property: 'og:type',
      content: 'website',
    },
  ];
};
