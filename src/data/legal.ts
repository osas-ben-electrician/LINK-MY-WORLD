export interface LegalSection {
  heading: string;
  body: string[];
}

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    heading: '1. Overview',
    body: [
      'LINK MY WORLD ("we", "our", "us") respects your privacy and is committed to being transparent about how our international platform collects, uses, and protects your information.',
    ],
  },
  {
    heading: '2. Information Collected',
    body: [
      'When you create a member account, we store your name, verified email address, selected country, optional profile photo, and the websites, apps, or businesses you submit for review.',
      'When you send a message through our Contact Us form, your name, email address, topic, and message are securely saved in our private owner support inbox so we can review and respond to your inquiry.',
      'Conversations with our Live AI Customer Care assistant are processed to answer your questions. For signed-in members, conversation records and escalated support tickets may be saved for follow-up support.',
    ],
  },
  {
    heading: '3. How Information Is Used',
    body: [
      'Account information is used to verify your email via confirmation link, manage your private Member Dashboard, notify you of approval stage updates, and prevent spam or abuse.',
      'Submitted website, mobile application, and business listings are kept private and pending until explicitly reviewed, approved, and set to GO LIVE by the platform owner.',
    ],
  },
  {
    heading: '4. Cookies and Local Storage',
    body: [
      'This website avoids intrusive advertising trackers and third-party behavioral ad cookies. Essential session storage is used for authentication security and basic interface preferences such as your chosen display language.',
    ],
  },
  {
    heading: '5. Data Protection and Security',
    body: [
      'We enforce strict database security rules so private member records, emails, support tickets, and contact inquiries are accessible only to the owning member and the authorized platform owner. All traffic runs over HTTPS.',
    ],
  },
  {
    heading: '6. Third-Party Services',
    body: [
      'Authentication and database storage run on Google Firebase. Fonts are loaded from Google Fonts, and external listing or social sharing links open third-party platforms that maintain their own privacy policies.',
    ],
  },
  {
    heading: '7. Your Rights and GDPR Information (European Economic Area)',
    body: [
      'Visitors located in the European Economic Area (EEA) and United Kingdom have statutory rights under applicable data protection law, including rights of access, rectification, erasure, restriction, portability, and objection where personal data is processed.',
    ],
  },
  {
    heading: '8. Data Deletion and Contact Procedures',
    body: [
      'You can edit or delete your own pending or live listings from your Member Dashboard. For privacy or account deletion requests, please send a message through the Contact Us page and our owner support team will review your request.',
    ],
  },
];

export const TERMS_SECTIONS: LegalSection[] = [
  {
    heading: '1. Acceptance of Terms',
    body: [
      'By browsing or using LINK MY WORLD, you agree to use this international directory platform lawfully, respectfully, and in accordance with these Terms of Service.',
    ],
  },
  {
    heading: '2. Purpose of the Platform',
    body: [
      'LINK MY WORLD connects people with approved websites, mobile applications, and businesses organised across 125 individual categories and 195 countries.',
    ],
  },
  {
    heading: '3. Public Submissions and Moderation',
    body: [
      'Submitting a website, mobile application, or business never publishes it automatically. Every submission enters a multi-stage owner review process before it can be approved and set to GO LIVE. Listings that violate platform rules may be rejected, blocked, suspended, or removed.',
    ],
  },
  {
    heading: '4. Acceptable Use',
    body: [
      'Members and visitors must not submit unlawful, deceptive, malicious, infringing, or harmful links or abuse our contact, appeal, or support forms.',
    ],
  },
  {
    heading: '5. External Links',
    body: [
      'LINK MY WORLD connects visitors with external websites, apps, and businesses. We do not control and are not responsible for the content, availability, or practices of external destinations.',
    ],
  },
  {
    heading: '6. Intellectual Property',
    body: [
      'The LINK MY WORLD name, official logo, slogan ("Connect • Discover • Grow"), layout, and original interface assets are reserved. Third-party trademarks referenced by listing owners remain the property of their respective owners.',
    ],
  },
  {
    heading: '7. Updates to These Terms',
    body: [
      'These terms may be updated as new features, moderation policies, and international compliance procedures are introduced.',
    ],
  },
];

export const HELP_TOPICS: LegalSection[] = [
  {
    heading: 'Searching and Exploring Live Listings',
    body: [
      'Use the search bar on the Home or Explore page to browse approved live websites, mobile applications, and businesses by keyword, listing type, category, or country. Click any listing card to open its full details view.',
    ],
  },
  {
    heading: 'Browsing All 125 Individual Categories',
    body: [
      'Open the Categories page to view every individually numbered category without merged names. You can search by keyword or filter alphabetically from A to Z.',
    ],
  },
  {
    heading: 'Finding Listings in 195 Countries',
    body: [
      'Visit the Countries page to browse all 195 sovereign countries with flag icons and regional filters across Africa, Americas, Asia, Europe, and Oceania.',
    ],
  },
  {
    heading: 'Submitting a Website, App, or Business',
    body: [
      'Create an account and confirm your email using the verification link sent to your inbox, then sign in to your Member Dashboard. Use the separate forms for Post Website, Post App, and Post Business. Each submission passes through owner review before appearing publicly.',
    ],
  },
  {
    heading: 'Contacting Support & Live AI Customer Care',
    body: [
      'Click the Live AI Customer Care assistant for instant guidance, or submit an inquiry on the Contact Us page so it is delivered directly to the platform owner inbox.',
    ],
  },
];

export const FAQ_ITEMS: Array<{ q: string; a: string }> = [
  {
    q: 'What is LINK MY WORLD?',
    a: 'LINK MY WORLD is an international directory platform created to connect people with approved websites, mobile applications, and businesses across 195 countries under one organised, accessible hub.',
  },
  {
    q: 'Are the listings on the homepage and Explore page real?',
    a: 'Yes. The public directory displays approved listings that have passed owner review and been set to GO LIVE. Blocked, suspended, or deleted listings are automatically removed from the public directory.',
  },
  {
    q: 'How many countries are supported?',
    a: 'All 195 countries (193 United Nations member states plus the Holy See and the State of Palestine) are individually selectable with flags, regional grouping, and search.',
  },
  {
    q: 'Why are categories separated instead of grouped together?',
    a: 'To make global discovery clear and accurate, every category has its own unique number, icon, and independent selection filter. Categories are never merged into vague catch-all labels.',
  },
  {
    q: 'If I submit a website, app, or business, does it appear immediately?',
    a: 'No. Submissions never go live automatically. Every submission is held as Pending and goes through multi-stage review before the owner clicks GO LIVE.',
  },
  {
    q: 'How do I create an account and submit a listing?',
    a: 'Click Create Account, fill in your details, and click the confirmation link sent to your email address. Once verified, sign in to access your Member Dashboard and open Post Website, Post App, or Post Business.',
  },
  {
    q: 'What if a business does not have a website link?',
    a: 'Businesses without an external website URL can still be submitted and published. Every live listing opens a dedicated details view displaying its name, description, category, country, location, and contact details.',
  },
  {
    q: 'Is LINK MY WORLD free to browse?',
    a: 'Yes. Browsing countries, searching categories, and exploring public directory sections is open and free for international visitors.',
  },
];
