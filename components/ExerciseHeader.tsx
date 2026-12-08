import Link from 'next/link';
import type { Route } from 'next';

export default function ExerciseHeader({ view, playHref }: {
  episodeId?: string;
  title?: string;
  view: 'study' | 'play';
  playHref?: Route;
}) {
  return <header className="exercise-heading simple-exercise-heading">
    <h1 className="sr-only">{view === 'study' ? 'Читать по-грузински' : 'Закрепить чтение в игре'}</h1>
    <nav className="exercise-navigation" aria-label="Читать или играть"><div className="exercise-view-tabs">
      <Link href="/study/all" aria-current={view === 'study' ? 'page' : undefined}>Читать</Link>
      <Link href={playHref ?? '/play/all'} aria-current={view === 'play' ? 'page' : undefined}>Играть</Link>
    </div></nav>
  </header>;
}
