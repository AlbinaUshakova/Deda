import type { Metadata } from 'next';

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'http://localhost:3000');

type EpisodePageKind = 'study' | 'play' | 'blocks';

function getEpisodeLabel(episodeId: string, title?: string | null) {
  const match = episodeId.match(/^ep(\d+)$/i);
  if (match) return `Урок ${match[1]}`;
  if (episodeId === 'favorites') return 'Избранное';
  if (episodeId === 'all') return 'Грузинский';
  if (episodeId === 'phrases') return 'Разговорные ситуации';
  return title?.trim() || episodeId;
}

function getKindCopy(kind: EpisodePageKind) {
  if (kind === 'study') {
    return {
      noun: 'карточки',
      description:
        'Карточки для чтения по-грузински: читай слова и фразы, слушай звуки букв и закрепляй прочитанное в игре.',
      path: 'study',
    };
  }
  if (kind === 'play') {
    return {
      noun: 'игра',
      description:
        'Игровая тренировка чтения по-грузински: закрепляй слова из просмотренных карточек, выбирая один из четырёх ответов.',
      path: 'play',
    };
  }
  return {
    noun: 'блоки',
    description:
      'Режим с блоками для сборки и повторения грузинских слов после урока.',
    path: 'blocks',
  };
}

export function getSiteUrl() {
  return siteUrl;
}

export function buildEpisodeMetadata(
  episodeId: string,
  title: string | null | undefined,
  kind: EpisodePageKind,
): Metadata {
  const label = getEpisodeLabel(episodeId, title);
  const kindCopy = getKindCopy(kind);
  const pageTitle = `${label} — ${kindCopy.noun} | Deda`;
  const description = `${label}. ${kindCopy.description}`;
  const url = `/${kindCopy.path}/${episodeId}`;

  return {
    title: pageTitle,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: pageTitle,
      description,
      url,
      type: 'website',
      locale: 'ru_RU',
      images: [
        {
          url: '/og-image-v2',
          width: 1200,
          height: 630,
          alt: pageTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description,
      images: ['/og-image-v2'],
    },
  };
}

