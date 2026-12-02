/** A line of the policy, optionally led by a bold label ("Locally stored data:"). */
export interface PolicyLine {
  label?: string;
  text: string;
}

/** A paragraph, or a bulleted list. */
export type PolicyBlock =
  { kind: 'paragraph'; line: PolicyLine } | { kind: 'list'; items: readonly PolicyLine[] };

/** One numbered section of the policy. */
export interface PolicySection {
  heading: string;
  blocks: readonly PolicyBlock[];
}

const p = (text: string): PolicyBlock => ({ kind: 'paragraph', line: { text } });

/** The privacy policy shown at /privacy, as the owner wrote it. */
export const PRIVACY_POLICY: {
  effectiveDate: string;
  sections: readonly PolicySection[];
  contactEmail: string;
} = {
  effectiveDate: 'December 3, 2026',
  sections: [
    {
      heading: '1. Introduction',
      blocks: [
        p(
          'Welcome to Touchline. We respect your privacy and are committed to protecting your information.',
        ),
        p(
          'This Privacy Policy explains how our application handles information when you use our website.',
        ),
      ],
    },
    {
      heading: '2. Information We Collect',
      blocks: [
        p('Our application is designed to operate primarily within your browser.'),
        p('We may process the following information:'),
        {
          kind: 'list',
          items: [
            {
              label: 'Locally stored data:',
              text: "Information and preferences you enter into the application may be saved in your browser's local storage.",
            },
            {
              label: 'Technical information:',
              text: 'Basic technical information may be processed by our hosting provider to maintain website functionality, security, and reliability.',
            },
            {
              label: 'Feed addresses you add:',
              text: "If you add your own RSS or Atom feed, or follow a podcast or YouTube channel, its feed's web address is sent to our server so it can check the feed and fetch its latest stories for you. We don't save that address in our database; it stays in your browser.",
            },
            {
              label: 'Creator searches:',
              text: "When you search for podcasts and YouTube channels in Settings, your search words go to Apple's podcast directory straight from your browser, and to our server, which asks YouTube.",
            },
            {
              label: 'Administrator account:',
              text: "The site administrator signs in with an email address, which is stored by our authentication provider so it can send sign-in links. Visitors don't need an account.",
            },
          ],
        },
        p('We do not require visitors to create an account.'),
      ],
    },
    {
      heading: '3. Local Storage',
      blocks: [
        p(
          'Our application uses browser local storage (localStorage) to save information and preferences on your device.',
        ),
        p('This means:'),
        {
          kind: 'list',
          items: [
            { text: 'Your locally stored application data remains in your browser.' },
            {
              text: 'Locally stored information is not automatically transmitted to our servers, except the web addresses of feeds you add and of podcasts and channels you follow, which our server uses to read them for you (see section 2).',
            },
            {
              text: 'Your information is not synchronized across devices unless explicitly supported.',
            },
            {
              text: "Clearing your browser's site data or local storage may permanently delete your saved application information.",
            },
          ],
        },
        p(
          'You can manage or delete locally stored information through your browser settings or any data-management functionality provided within the application.',
        ),
      ],
    },
    {
      heading: '4. Information Sharing',
      blocks: [
        p('We do not sell, rent, or trade your personal information.'),
        p('Information stored exclusively in your browser is not shared with us.'),
        p(
          'We may disclose limited technical information when necessary to operate our website, comply with legal obligations, or protect our rights and users.',
        ),
      ],
    },
    {
      heading: '5. Third-Party Services',
      blocks: [
        p('Our website relies on these third-party providers:'),
        {
          kind: 'list',
          items: [
            { label: 'Google Firebase Hosting', text: 'hosts and delivers the website.' },
            {
              label: 'Supabase',
              text: 'runs our database, administrator sign-in and server functions.',
            },
            {
              label: 'Cloudflare Turnstile',
              text: 'checks for bots on the administrator sign-in form.',
            },
            {
              label: 'Apple Podcasts',
              text: 'answers podcast searches, which your browser sends to Apple directly.',
            },
            {
              label: 'YouTube (Google)',
              text: 'answers channel searches, which our server sends for you.',
            },
          ],
        },
        p(
          'These providers may process limited technical information, such as your IP address and browser details, in accordance with their own privacy policies.',
        ),
        p(
          "Stories in the app link to their publishers' websites. When you open one, that publisher's own privacy policy applies.",
        ),
        p('We are not responsible for the independent privacy practices of third-party services.'),
      ],
    },
    {
      heading: '6. Data Security',
      blocks: [
        p('We take reasonable measures to protect the application and its infrastructure.'),
        p(
          'However, no method of electronic storage or transmission is completely secure. Information stored in your browser may be accessible to scripts running on the same website.',
        ),
        p('We recommend avoiding the storage of highly sensitive information in the application.'),
      ],
    },
    {
      heading: "7. Children's Privacy",
      blocks: [
        p(
          'Our application is not specifically directed toward children under the age of 13. We do not knowingly collect personal information from children under 13.',
        ),
      ],
    },
    {
      heading: '8. Changes to This Policy',
      blocks: [
        p(
          'We may update this Privacy Policy periodically to reflect changes to our application or privacy practices.',
        ),
        p('Any updates will be published on this page with a revised effective date.'),
      ],
    },
    {
      heading: '9. Contact Us',
      blocks: [p('If you have questions about this Privacy Policy, please contact us:')],
    },
  ],
  contactEmail: 'edhwang.dev@gmail.com',
};
