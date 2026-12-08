import Link from 'next/link';
import type { Route } from 'next';

export default function ExerciseHeader({ episodeId, title, view, playHref }: {
  episodeId: string;
  title: string;
  view: 'study' | 'play';
  playHref?: Route;
}) {
  const studyHref = `/study/${episodeId}` as Route;
  const gameHref = playHref ?? (`/play/${episodeId}` as Route);
  const readerHref = { pathname: '/reader', query: /^ep\d+$/.test(episodeId) ? { lesson: episodeId } : undefined };

  return <header className="exercise-heading">
    <div><p className="ui-kicker">Грузинский · чтение и практика</p><h1>{title.replace(/^⭐\s*/, '')}<span> · {view === 'study' ? 'карточки' : 'игра'}</span></h1></div>
    <nav className="exercise-navigation" aria-label="Навигация занятия">
      <Link href="/lessons" className="exercise-back">← К урокам</Link>
      <div className="exercise-view-tabs">
        <Link href={studyHref} aria-current={view === 'study' ? 'page' : undefined}>Карточки</Link>
        <Link href={gameHref} aria-current={view === 'play' ? 'page' : undefined}>Игра</Link>
        <Link href={readerHref}>Читалка</Link>
      </div>
    </nav>
  </header>;
}
