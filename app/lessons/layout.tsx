import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Уроки грузинского алфавита и чтения | Deda',
  description:
    'Уроки грузинского алфавита и чтения по-грузински: новые буквы, карточки со словами, избранное и игровые режимы для закрепления.',
  keywords: [
    'уроки грузинского алфавита',
    'уроки чтения по-грузински',
    'грузинские буквы',
    'карточки грузинский язык',
    'грузинский язык для начинающих',
  ],
  alternates: {
    canonical: '/lessons',
  },
  openGraph: {
    title: 'Уроки грузинского алфавита и чтения | Deda',
    description:
      'Уроки грузинского алфавита и чтения по-грузински: новые буквы, карточки со словами, избранное и игровые режимы для закрепления.',
    url: '/lessons',
    type: 'website',
    locale: 'ru_RU',
    siteName: 'Deda',
    images: [
      {
        url: '/og-image-v2',
        width: 1200,
        height: 630,
        alt: 'Уроки грузинского алфавита и чтения | Deda',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Уроки грузинского алфавита и чтения | Deda',
    description:
      'Уроки грузинского алфавита и чтения по-грузински: новые буквы, карточки со словами, избранное и игровые режимы для закрепления.',
    images: ['/og-image-v2'],
  },
};

export default function LessonsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
