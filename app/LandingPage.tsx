import type { Metadata } from 'next';
import { loadEpisode } from '@/lib/content';
import StudyClient from './study/[episodeId]/StudyClient';

export const landingMetadata: Metadata = {
  title: 'Грузинский алфавит и чтение для начинающих | Deda',
  description:
    'Учите грузинский алфавит, слушайте буквы, читайте карточки и закрепляйте чтение по-грузински в игре.',
  keywords: [
    'грузинский алфавит',
    'грузинский язык для начинающих',
    'как читать по-грузински',
    'учить грузинские буквы',
    'грузинские карточки',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Грузинский алфавит и чтение для начинающих | Deda',
    description:
      'Учите грузинский алфавит, слушайте буквы, читайте карточки и закрепляйте чтение по-грузински в игре.',
    url: '/',
    siteName: 'Deda',
    locale: 'ru_RU',
    type: 'website',
    images: [
      {
        url: '/og-image-v2',
        width: 1200,
        height: 630,
        alt: 'Грузинский алфавит и чтение для начинающих | Deda',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Грузинский алфавит и чтение для начинающих | Deda',
    description:
      'Учите грузинский алфавит, слушайте буквы, читайте карточки и закрепляйте чтение по-грузински в игре.',
    images: ['/og-image-v2'],
  },
};

export default async function LandingPage() {
  return <StudyClient episodeId="all" bundled={await loadEpisode('all')} />;
}
