import Image from 'next/image';
import type { Metadata } from 'next';
import Link from 'next/link';
import LandingAlphabet from '@/components/LandingAlphabet';

const lightInterfaceSlots: Array<{
  title: string;
  description: string;
  src: string;
  cropFrame?: boolean;
  mobileContain?: boolean;
  objectLeft?: boolean;
}> = [
  {
    title: 'Послушай новые буквы',
    description: 'Знакомься с буквами постепенно и слушай их звучание',
    src: '/landing/deda-light-screen-panel.png',
  },
  {
    title: 'Прочитай первые слова',
    description: 'Тренируй чтение только на уже знакомых буквах',
    src: '/landing/deda-light-card-batumi.png',
    objectLeft: true,
  },
  {
    title: 'Проверь себя',
    description: 'Вспомни значение слова и сразу увидь правильный ответ',
    src: '/landing/deda-mar19-screen-6.png',
  },
  {
    title: 'Закрепи в игре',
    description: 'Повторяй слова в короткой игровой практике',
    src: '/landing/deda-mar19-screen-7.png',
  },
];

const darkInterfaceSlots: Array<{
  title: string;
  description: string;
  src: string;
  cropFrame?: boolean;
  mobileContain?: boolean;
  objectLeft?: boolean;
}> = [
  {
    title: 'Послушай новые буквы',
    description: 'Знакомься с буквами постепенно и слушай их звучание',
    src: '/landing/deda-dark-screen-panel-2.png',
  },
  {
    title: 'Прочитай первые слова',
    description: 'Тренируй чтение только на уже знакомых буквах',
    src: '/landing/deda-mar19-screen-2.png',
    objectLeft: true,
  },
  {
    title: 'Проверь себя',
    description: 'Вспомни значение слова и сразу увидь правильный ответ',
    src: '/landing/deda-mar19-screen-3.png',
  },
  {
    title: 'Закрепи в игре',
    description: 'Повторяй слова в короткой игровой практике',
    src: '/landing/deda-mar19-screen-4.png',
  },
];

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

export default function LandingPage() {
  const landingJsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Deda',
      url: 'https://deda-game.vercel.app/',
      inLanguage: 'ru',
      about: [
        'Грузинский алфавит',
        'Чтение по-грузински',
        'Изучение грузинского языка',
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'EducationalWebApp',
      name: 'Deda',
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Web',
      inLanguage: 'ru',
      educationalUse: 'practice',
      teaches: [
        'грузинский алфавит',
        'чтение по-грузински',
        'базовые грузинские слова',
      ],
      description:
        'Веб-приложение для изучения грузинского алфавита и тренировки чтения через карточки, звук и игру.',
      url: 'https://deda-game.vercel.app/',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Зачем учиться читать по-грузински?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Когда ты читаешь, вывески, меню и простые слова вокруг начинают работать на тебя — и грузинский язык запоминается сам.',
          },
        },
        {
          '@type': 'Question',
          name: 'Как установить Deda как приложение?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Откройте сайт в браузере, нажмите «Поделиться» и выберите «На экран Домой» (Add to Home Screen). После этого Deda открывается как обычное приложение.',
          },
        },
        {
          '@type': 'Question',
          name: 'С чего начать изучение грузинского алфавита?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Сначала покликайте буквы алфавита и послушайте звук, затем откройте уроки и начните с первого — так мозг привыкает сперва к буквам, а потом к словам.',
          },
        },
      ],
    },
  ];

  const landingStyles = `
    .header-control-btn--alphabet {
      display: none !important;
    }

    .landing-shell {
      position: relative;
      overflow-x: clip;
    }

    .landing-shell::before {
      content: '';
      position: absolute;
      inset: -80px 0 auto 0;
      height: 680px;
      background:
        radial-gradient(58% 78% at 82% 6%, rgba(249, 115, 22, 0.11), transparent 62%),
        radial-gradient(46% 62% at 6% -6%, rgba(251, 191, 36, 0.10), transparent 58%);
      pointer-events: none;
      z-index: 0;
    }

    .landing-shell > section {
      position: relative;
      z-index: 1;
    }

    .landing-hero-grid {
      align-items: center;
      gap: clamp(32px, 5vw, 84px);
    }

    .landing-copy {
      max-width: min(100%, 640px);
    }

    .landing-copy p {
      text-wrap: balance;
    }

    .landing-eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 13px 6px 11px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 600;
      letter-spacing: -0.01em;
      color: color-mix(in srgb, var(--accent) 82%, #111827 18%);
      background: color-mix(in srgb, var(--accent) 10%, white 90%);
      border: 1px solid color-mix(in srgb, var(--accent) 22%, transparent);
    }

    .landing-eyebrow-native {
      font-weight: 700;
      color: color-mix(in srgb, var(--accent) 90%, #111827 10%);
    }

    .landing-eyebrow-dot {
      width: 4px;
      height: 4px;
      border-radius: 999px;
      background: currentColor;
      opacity: 0.5;
    }

    .landing-subtitle {
      max-width: 540px;
      text-wrap: balance;
    }

    .landing-metrics {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin: 24px 0 0;
      padding: 0;
      list-style: none;
    }

    .landing-metric {
      display: inline-flex;
      align-items: baseline;
      gap: 7px;
      padding: 9px 14px;
      border-radius: 14px;
      background: color-mix(in srgb, var(--text-primary) 4%, white 96%);
      border: 1px solid rgba(148, 163, 184, 0.22);
      font-size: 13.5px;
      letter-spacing: -0.01em;
      color: var(--text-secondary);
    }

    .landing-metric b {
      font-size: 15px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--text-primary);
    }

    .landing-alphabet-hint {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 14px;
      padding-left: 18px;
      max-width: 680px;
      font-size: 14px;
      line-height: 1.42;
      color: var(--text-secondary);
      letter-spacing: -0.01em;
      text-align: center;
    }

    .landing-alphabet-hint::before {
      content: '';
      position: absolute;
      left: 0;
      top: 50%;
      width: 8px;
      height: 8px;
      border-radius: 999px;
      transform: translateY(-50%);
      background: var(--accent);
      box-shadow: 0 0 0 0 rgba(249, 115, 22, 0.28);
      animation: landingHintPulse 1.4s ease-in-out infinite;
    }

    .landing-alphabet-hint strong {
      color: inherit;
      font-weight: 500;
    }

    .landing-list-arrow {
      display: inline-flex;
      margin-left: 8px;
      color: var(--accent);
      font-size: 20px;
      line-height: 1;
      animation: landingHintNudge 1.1s ease-in-out infinite;
      transform-origin: left center;
      will-change: transform, opacity;
    }

    @keyframes landingHintNudge {
      0%, 100% {
        transform: translateX(0);
        opacity: 0.65;
      }
      50% {
        transform: translateX(7px);
        opacity: 1;
      }
    }

    @keyframes landingHintPulse {
      0%, 100% {
        opacity: 0.75;
        box-shadow: 0 0 0 0 rgba(249, 115, 22, 0.12);
      }
      50% {
        opacity: 1;
        box-shadow: 0 0 0 6px rgba(249, 115, 22, 0.02);
      }
    }

    .landing-alpha-card {
      position: relative;
      width: 100%;
      max-width: clamp(290px, 31vw, 440px);
      margin-inline: auto;
    }

    .landing-alpha-cat {
      position: absolute;
      right: 10px;
      bottom: -88px;
      pointer-events: none;
    }

    .landing-screens-grid {
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: max-content;
      gap: 16px;
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      overscroll-behavior-x: contain;
      padding: 0 2px 14px;
      scrollbar-width: thin;
      -webkit-overflow-scrolling: touch;
    }

    .landing-screens-grid--dark {
      display: none;
    }

    .landing-screen-item {
      width: fit-content;
      scroll-snap-align: start;
      scroll-snap-stop: always;
      border-radius: 24px;
      overflow: hidden;
      border: 1px solid rgba(148, 163, 184, 0.34);
      background: transparent;
      box-shadow: none;
    }

    .landing-screen-item--crop-frame {
      width: min(78vw, 360px);
      max-height: min(50vh, 520px);
    }

    .landing-screen-media {
      width: min(84vw, 404px);
      max-width: min(84vw, 404px);
      height: min(32vh, 258px);
      display: block;
      object-fit: cover;
      object-position: top center;
    }

    .landing-screen-media--left {
      object-position: top left;
    }

    .landing-screen-item--crop-frame .landing-screen-media {
      width: 100%;
      height: min(50vh, 520px);
      max-width: none;
      object-fit: cover;
      object-position: 64% 54%;
      transform: scale(1.2);
      transform-origin: center center;
    }

    .landing-swipe-hint {
      display: none;
      margin-top: 6px;
      font-size: 12px;
      color: var(--text-secondary);
      letter-spacing: -0.01em;
    }

    .landing-stat-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 160px));
      gap: 14px;
    }

    .landing-cta-btn {
      width: fit-content;
      min-width: 154px;
    }

    .landing-cta-row {
      display: inline-flex;
      align-items: flex-end;
      flex-wrap: nowrap;
      gap: 2px;
    }

    .landing-cta-cat {
      flex: 0 0 auto;
      transform: translateY(14px);
    }

    .landing-content-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 18px;
      margin-top: 22px;
    }

    .landing-content-card {
      min-width: 0;
      position: relative;
      overflow: hidden;
      border-radius: 26px;
      border: 1px solid rgba(148, 163, 184, 0.2);
      background: color-mix(in srgb, var(--text-primary) 3%, white 97%);
      padding: 24px 24px 22px;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
      transition: transform 200ms ease, box-shadow 200ms ease, border-color 200ms ease;
    }

    .landing-content-card::after {
      content: '';
      position: absolute;
      inset: auto -30px -30px auto;
      width: 120px;
      height: 120px;
      border-radius: 999px;
      background: radial-gradient(circle, rgba(249,115,22,0.10) 0%, rgba(249,115,22,0) 70%);
      opacity: 0;
      transition: opacity 220ms ease;
      pointer-events: none;
    }

    .landing-content-card:hover {
      transform: translateY(-3px);
      border-color: rgba(249, 115, 22, 0.22);
      box-shadow: 0 20px 44px rgba(15, 23, 42, 0.08);
    }

    .landing-content-card:hover::after {
      opacity: 1;
    }

    .landing-card-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 34px;
      height: 34px;
      border-radius: 999px;
      background: color-mix(in srgb, var(--accent) 12%, white 88%);
      color: color-mix(in srgb, var(--accent) 84%, #111827 16%);
      font-size: 13px;
      font-weight: 700;
      letter-spacing: -0.02em;
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.75);
    }

    .landing-card-kicker {
      margin-top: 14px;
      font-size: 11px;
      font-weight: 700;
      line-height: 1;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--text-tertiary);
    }

    .landing-card-copy {
      margin-top: 10px;
      color: var(--text-secondary);
      line-height: 1.65;
    }

    .landing-faq-list {
      display: grid;
      grid-template-columns: 1fr;
      gap: 14px;
      margin-top: 18px;
    }

    .landing-faq-item {
      min-width: 0;
      position: relative;
      overflow: hidden;
      border-radius: 22px;
      border: 1px solid rgba(148, 163, 184, 0.2);
      background: color-mix(in srgb, var(--text-primary) 2.5%, white 97.5%);
      padding: 20px 20px 18px;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
      transition: border-color 200ms ease, box-shadow 200ms ease;
    }

    .landing-faq-item:hover {
      border-color: rgba(249, 115, 22, 0.2);
      box-shadow: 0 14px 32px rgba(15, 23, 42, 0.06);
    }

    .landing-faq-index {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      border-radius: 999px;
      background: rgba(15, 23, 42, 0.06);
      color: var(--text-secondary);
      font-size: 12px;
      font-weight: 700;
      letter-spacing: -0.02em;
    }

    .landing-inline-link {
      color: color-mix(in srgb, var(--accent) 88%, #111827 12%);
      text-decoration: none;
      border-bottom: 1px solid color-mix(in srgb, var(--accent) 34%, transparent);
      transition: border-color 180ms ease, color 180ms ease;
    }

    .landing-inline-link:hover {
      border-color: color-mix(in srgb, var(--accent) 58%, transparent);
    }

    html[data-theme='dark'] .landing-shell {
      background: var(--app-bg);
    }

    html[data-theme='dark'] .landing-title {
      color: rgba(249, 247, 242, 0.97);
    }

    html[data-theme='dark'] .landing-subtitle,
    html[data-theme='dark'] .landing-alphabet-hint {
      color: rgba(224, 216, 206, 0.82);
    }

    html[data-theme='dark'] .landing-alphabet-hint::before {
      background: rgba(251, 146, 60, 0.82);
      box-shadow: 0 0 0 0 rgba(251, 146, 60, 0.18);
    }

    html[data-theme='dark'] .landing-screen-item {
      border-color: rgba(148, 163, 184, 0.22);
      background: rgba(30, 32, 38, 0.34);
      box-shadow: 0 10px 24px rgba(2, 6, 23, 0.14);
    }

    html[data-theme='dark'] .landing-screens-grid--light {
      display: none;
    }

    html[data-theme='dark'] .landing-screens-grid--dark {
      display: grid;
    }

    html[data-theme='dark'] .landing-cta-btn {
      box-shadow: 0 8px 16px rgba(249, 115, 22, 0.1);
    }

    html[data-theme='dark'] .landing-content-card,
    html[data-theme='dark'] .landing-faq-item {
      border-color: rgba(148, 163, 184, 0.18);
      background: rgba(38, 40, 47, 0.55);
      box-shadow: 0 1px 2px rgba(2, 6, 23, 0.24);
    }

    html[data-theme='dark'] .landing-content-card:hover,
    html[data-theme='dark'] .landing-faq-item:hover {
      border-color: rgba(249, 115, 22, 0.24);
      box-shadow: 0 20px 44px rgba(2, 6, 23, 0.28);
    }

    html[data-theme='dark'] .landing-eyebrow {
      color: rgba(255, 186, 118, 0.96);
      background: rgba(249, 115, 22, 0.12);
      border-color: rgba(249, 115, 22, 0.24);
    }

    html[data-theme='dark'] .landing-eyebrow-native {
      color: rgba(255, 202, 138, 0.98);
    }

    html[data-theme='dark'] .landing-metric {
      background: rgba(255, 255, 255, 0.04);
      border-color: rgba(148, 163, 184, 0.18);
      color: rgba(224, 216, 206, 0.82);
    }

    html[data-theme='dark'] .landing-metric b {
      color: rgba(249, 247, 242, 0.95);
    }

    html[data-theme='dark'] .landing-card-badge {
      background: rgba(249, 115, 22, 0.14);
      color: rgba(255, 202, 138, 0.98);
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.04);
    }

    html[data-theme='dark'] .landing-faq-index {
      background: rgba(255, 255, 255, 0.06);
      color: rgba(224, 216, 206, 0.82);
    }

    html[data-theme='dark'] .landing-inline-link {
      color: rgba(255, 186, 118, 0.96);
      border-bottom-color: rgba(255, 186, 118, 0.28);
    }

    html[data-theme='dark'] .landing-screens-grid {
      filter: saturate(0.96) contrast(1.03);
    }

    html[data-theme='dark'] .landing-screens-grid + .landing-screens-grid {
      filter: saturate(0.98) contrast(1.04);
    }

    html[data-theme='dark'] .landing-showcase-section {
      margin-top: 12px;
    }

    html[data-theme='dark'] .landing-showcase-title {
      color: rgba(238, 232, 224, 0.88);
    }

    @media (min-width: 768px) {
      .landing-hero-grid {
        gap: clamp(18px, 3vw, 36px);
        grid-template-columns: minmax(0, 1.08fr) minmax(250px, 0.92fr);
      }

    }

    @media (min-width: 1024px) {
      .landing-hero-grid {
        gap: clamp(16px, 2.2vw, 28px);
        grid-template-columns: minmax(0, 1.04fr) minmax(300px, 0.96fr);
      }

      .landing-content-grid,
      .landing-faq-list {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }

    @media (min-width: 1280px) {
      .landing-hero-grid {
        gap: clamp(18px, 2.4vw, 34px);
        grid-template-columns: minmax(0, 1fr) minmax(340px, 430px);
      }

      .landing-screens-grid {
        grid-auto-columns: max-content;
      }
    }

    @media (min-width: 1600px) {
      .landing-hero-grid {
        gap: clamp(28px, 3vw, 48px);
        grid-template-columns: minmax(0, 1fr) minmax(420px, 520px);
      }

      .landing-alpha-card {
        max-width: 500px;
      }
    }

    @media (max-width: 767px) {
      .landing-hero-grid {
        justify-items: center;
      }

      .landing-copy {
        max-width: 720px;
      }

      .landing-alphabet-hint {
        max-width: 100%;
        font-size: 15px;
        color: color-mix(in srgb, var(--text-primary) 72%, white 28%);
      }

      .landing-alpha-card {
        max-width: min(100%, 520px);
      }

      .landing-alpha-cat {
        right: 8px;
        bottom: -66px;
      }

      .landing-screens-grid {
        grid-auto-columns: max-content;
      }
    }

    @media (max-width: 767px) {
      .landing-shell {
        overflow-x: hidden;
      }

      .landing-copy {
        max-width: 100%;
        text-align: center;
      }

      .landing-metrics {
        justify-content: center;
      }

      .landing-alphabet-hint {
        max-width: min(100%, 360px);
        justify-content: center;
        padding: 10px 14px;
        border-radius: 18px;
        background: transparent;
        box-shadow: none;
        font-size: 14px;
        line-height: 1.4;
      }

      .landing-alpha-card {
        max-width: min(100%, 392px);
      }

      .landing-alpha-cat {
        display: none;
      }

      .landing-stat-grid {
        grid-template-columns: 1fr;
      }

      .landing-content-grid,
      .landing-faq-list {
        gap: 10px;
      }

      .landing-cta-btn {
        width: 100%;
        min-width: 0;
      }

      .landing-cta-row {
        display: flex;
        width: 100%;
        justify-content: center;
        align-items: flex-end;
        flex-wrap: nowrap;
        gap: 3px;
      }

      .landing-cta-cat {
        margin-right: -6px;
        transform: translateY(24px);
      }

      .landing-screens-grid {
        grid-auto-columns: max-content;
        gap: 8px;
        padding-bottom: 4px;
        overflow-x: auto;
        overflow-y: hidden;
        padding-inline: 6px;
        scrollbar-width: none;
        scroll-padding-inline: 6px;
        scroll-snap-type: x proximity;
      }

      .landing-screens-grid::-webkit-scrollbar {
        display: none;
      }

      .landing-screen-item {
        width: min(78vw, 296px);
        aspect-ratio: 296 / 214;
        border-color: rgba(148, 163, 184, 0.22);
        background: rgba(255, 255, 255, 0.6);
        box-shadow: none;
      }

      html[data-theme='dark'] .landing-screen-item {
        border-color: rgba(148, 163, 184, 0.2);
        background: rgba(31, 34, 40, 0.3);
        box-shadow: none;
      }

      .landing-screen-media {
        width: 100%;
        max-width: none;
        height: 100%;
        max-height: none;
        object-fit: cover;
        object-position: top center;
      }

      .landing-screen-item {
        scroll-snap-align: center;
      }

      .landing-screen-item--crop-frame {
        width: min(78vw, 286px);
        aspect-ratio: 286 / 360;
        max-height: none;
      }

      .landing-screen-item--crop-frame .landing-screen-media {
        width: 100%;
        height: 100%;
      }

      .landing-screen-media--contain-mobile {
        object-fit: contain;
        object-position: center top;
      }

      .landing-swipe-hint {
        display: block;
        margin-top: 8px;
      }

      .landing-screen-item:nth-child(n + 5) {
        display: none;
      }

      .landing-method-section {
        display: none;
      }

      .landing-screens-grid {
        margin-top: 20px;
      }
    }

    @media (max-width: 479px) {
      .landing-hero-grid {
        gap: 18px;
      }

      .landing-alphabet-hint {
        font-size: 12px;
        line-height: 1.45;
      }

      .landing-alpha-card {
        max-width: 100%;
      }
    }

    @media (display-mode: standalone) and (max-width: 767px) {
      .landing-screens-grid {
        grid-auto-columns: 296px;
        scroll-snap-type: none;
        scroll-padding-inline: 0;
      }

      .landing-screen-item {
        width: 296px;
      }

      .landing-screen-item--crop-frame {
        width: 286px;
      }
    }

    @media (max-width: 767px) {
      html[data-standalone='true'] .landing-screens-grid {
        grid-auto-columns: 296px;
        scroll-snap-type: none;
        scroll-padding-inline: 0;
      }

      html[data-standalone='true'] .landing-screen-item {
        width: 296px;
      }

      html[data-standalone='true'] .landing-screen-item--crop-frame {
        width: 286px;
      }
    }
  `;

  return (
    <main className="landing-shell min-h-screen bg-[var(--app-bg)] text-[var(--app-text)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(landingJsonLd) }}
      />
      <style dangerouslySetInnerHTML={{ __html: landingStyles }} />
      <section className="mx-auto flex w-full max-w-[1240px] flex-col justify-center px-4 pt-12 sm:px-6 sm:pt-20 lg:px-8 lg:pt-24">
        <div className="landing-hero-grid grid grid-cols-1 md:grid-cols-[minmax(0,1.08fr)_minmax(250px,0.92fr)]">
          <div className="landing-copy max-w-none md:col-start-1 md:row-start-1">
            <span className="landing-eyebrow">
              Грузинский алфавит
            </span>
            <h1 className="landing-title mt-5 max-w-[620px] text-[clamp(30px,5vw,56px)] font-semibold leading-[1.03] tracking-[-0.03em]">
              Учимся читать
              <br />
              по-грузински играя
            </h1>
            <p className="landing-subtitle mt-5 text-[clamp(16px,2vw,21px)] leading-[1.45] text-[var(--text-secondary)]">
              Начни с 7 букв — и уже сможешь прочитать первые слова по-грузински.
            </p>
            <div className="landing-cta-row mt-4">
              <Image
                src="/images/deda-cat.png"
                alt="Кот-маскот Deda, приложения для изучения грузинского алфавита"
                width={136}
                height={136}
                priority
                className="landing-cta-cat h-auto w-[96px] shrink-0 object-contain drop-shadow-[0_8px_18px_rgba(15,23,42,0.08)] sm:w-[108px] lg:w-[122px]"
              />
              <div className="flex flex-col items-center gap-2">
                <a
                  href="/lessons"
                  className="landing-cta-btn inline-flex h-[54px] items-center justify-center rounded-2xl border border-[var(--accent)] bg-[var(--accent)] px-[18px] text-[18px] font-semibold text-white transition-opacity hover:opacity-90"
                >
                  Начать первый урок
                </a>
                <p className="text-center text-[13px] text-[var(--text-secondary)]">
                  8 минут · бесплатно · без регистрации
                </p>
              </div>
            </div>
            <ul className="landing-metrics">
              <li className="landing-metric"><b>33</b> буквы алфавита</li>
              <li className="landing-metric"><b>9</b> уроков чтения</li>
              <li className="landing-metric"><b>со звуком</b> каждой буквы</li>
            </ul>
            <p className="mt-4 max-w-[610px] text-[15px] leading-6 text-[var(--text-secondary)]">
              После 9 уроков ты узнаешь все 33 буквы и сможешь читать простые грузинские слова.
            </p>
          </div>

          <div className="relative mt-12 w-full max-w-[458px] md:col-start-2 md:row-span-2 md:row-start-1 md:mt-8 md:-ml-[52px] md:justify-self-start lg:-ml-[64px] lg:max-w-[540px]">
            <div className="flex flex-col items-center gap-1">
              <div className="text-[14px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
                Грузинский алфавит
              </div>
              <div className="landing-alphabet-hint self-center">
                <div>
                  Нажми на букву и послушай звук
                </div>
              </div>
              <div className="landing-alpha-card min-w-0 self-center">
                <LandingAlphabet />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-showcase-section mx-auto mt-12 w-full max-w-[1240px] px-4 pb-12 pt-0 sm:mt-4 sm:px-6 sm:pb-16 sm:pt-0 lg:mt-6 lg:px-8 lg:pb-20 lg:pt-1">
        <div className="max-w-[760px]">
          <h2 className="landing-showcase-title text-[clamp(20px,2.4vw,26px)] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            Что внутри Deda
          </h2>
        </div>

        <div className="landing-screens-grid landing-screens-grid--light mt-10 sm:mt-6">
          {lightInterfaceSlots.map(slot => (
            <div
              key={slot.src}
              className={`landing-screen-item${slot.cropFrame ? ' landing-screen-item--crop-frame' : ''}`}
            >
              <img
                src={slot.src}
                alt={`Deda — ${slot.description}: изучение грузинского алфавита и чтения`}
                width={800}
                height={1600}
                loading="lazy"
                decoding="async"
                className={`landing-screen-media${slot.mobileContain ? ' landing-screen-media--contain-mobile' : ''}${slot.objectLeft ? ' landing-screen-media--left' : ''}`}
              />
              <div className="border-t border-slate-200/70 bg-[var(--surface-card)] px-4 py-3">
                <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">{slot.title}</h3>
                <p className="mt-1 max-w-[360px] text-[12px] leading-5 text-[var(--text-secondary)]">
                  {slot.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="landing-screens-grid landing-screens-grid--dark mt-10 sm:mt-6">
          {darkInterfaceSlots.map(slot => (
            <div
              key={slot.src}
              className={`landing-screen-item${slot.cropFrame ? ' landing-screen-item--crop-frame' : ''}`}
            >
              <img
                src={slot.src}
                alt={`Deda — ${slot.description}: изучение грузинского алфавита и чтения`}
                width={800}
                height={1600}
                loading="lazy"
                decoding="async"
                className={`landing-screen-media${slot.mobileContain ? ' landing-screen-media--contain-mobile' : ''}${slot.objectLeft ? ' landing-screen-media--left' : ''}`}
              />
              <div className="border-t border-slate-200/70 bg-[var(--surface-card)] px-4 py-3">
                <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">{slot.title}</h3>
                <p className="mt-1 max-w-[360px] text-[12px] leading-5 text-[var(--text-secondary)]">
                  {slot.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        <section className="mt-10 max-w-[1240px] text-[14px] leading-7 text-[var(--text-secondary)] sm:mt-12">
          <h2 className="mt-3 text-[22px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            Как помогает Deda
          </h2>
          <div className="landing-content-grid mt-6">
            <article className="landing-content-card">
              <span className="landing-card-badge">01</span>
              <div className="landing-card-kicker">Старт</div>
              <h3 className="mt-2 text-[17px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                Алфавит
              </h3>
              <p className="landing-card-copy">
                Смотришь на букву и слышишь её звук. Глаз и ухо быстро привыкают к алфавиту.
              </p>
            </article>
            <article className="landing-content-card">
              <span className="landing-card-badge">02</span>
              <div className="landing-card-kicker">Практика</div>
              <h3 className="mt-2 text-[17px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                Карточки
              </h3>
              <p className="landing-card-copy">
                Читаешь слова целиком по карточкам и начинаешь узнавать их с ходу.
              </p>
            </article>
            <article className="landing-content-card">
              <span className="landing-card-badge">03</span>
              <div className="landing-card-kicker">Повтор</div>
              <h3 className="mt-2 text-[17px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                Игра
              </h3>
              <p className="landing-card-copy">
                Короткая игра сразу после урока закрепляет новые буквы и слова.
              </p>
            </article>
          </div>

          <div className="mt-8 max-w-[1240px]">
            <h2 className="mt-3 text-[22px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              Частые вопросы
            </h2>
            <div className="landing-faq-list">
              <article className="landing-faq-item">
                <span className="landing-faq-index">01</span>
                <h3 className="mt-3 text-[16px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                  Зачем учиться читать по-грузински?
                </h3>
                <p className="mt-2">
                  Когда ты читаешь, вывески, меню и простые слова вокруг начинают работать на тебя — и грузинский язык запоминается сам.
                </p>
              </article>
              <article className="landing-faq-item">
                <span className="landing-faq-index">02</span>
                <h3 className="mt-3 text-[16px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                  Как установить Deda как приложение?
                </h3>
                <p className="mt-2">
                  Открой сайт в браузере, нажми «Поделиться» и выбери «На экран Домой» (Add to Home Screen). После этого Deda открывается как обычное приложение.
                </p>
              </article>
              <article className="landing-faq-item">
                <span className="landing-faq-index">03</span>
                <h3 className="mt-3 text-[16px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                  С чего начать изучение грузинского алфавита?
                </h3>
                <p className="mt-2">
                  Покликай буквы алфавита и послушай звук, затем открой <Link href="/lessons" className="landing-inline-link">уроки</Link> и начни с первого — так мозг привыкает сперва к буквам, а потом к словам.
                </p>
              </article>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}
