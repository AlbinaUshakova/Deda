import Link from 'next/link';
import type { Route } from 'next';

export default function ExerciseHeader({ episodeId, title, view, playHref }: {
  episodeId: string;
  title: string;
  view: 'study' | 'play';
  playHref?: Route;
}) {
  return <header className="exercise-heading">
    <h1>{episodeId === 'all' ? 'Грузинский' : title.replace(/^⭐\s*/, '')}</h1>
    <nav className="exercise-navigation" aria-label="Навигация занятия">
      <Link href="/lessons" className="exercise-back">Уроки</Link>
      <div className="exercise-view-tabs">
        <Link href={`/study/${episodeId}` as Route} aria-current={view === 'study' ? 'page' : undefined}>Читать</Link>
        <Link href={playHref ?? `/play/${episodeId}` as Route} aria-current={view === 'play' ? 'page' : undefined}>Играть</Link>
      </div>
    </nav>
  </header>;
}
