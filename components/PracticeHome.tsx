'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { addPracticeDays, emptyPractice, practiceDate, type PracticeState } from '@/lib/practice';
import { PRACTICE_UPDATED, readPractice } from '@/lib/practiceStorage';
import { trackEvent } from '@/lib/analytics';

export default function PracticeHome() {
  const [state, setState] = useState<PracticeState>(emptyPractice);
  const [ready, setReady] = useState(false);
  const [today, setToday] = useState(practiceDate);
  useEffect(() => {
    const sync = () => { setState(readPractice()); setToday(practiceDate()); setReady(true); };
    sync();
    window.addEventListener(PRACTICE_UPDATED, sync);
    window.addEventListener('storage', sync);
    window.addEventListener('focus', sync);
    return () => {
      window.removeEventListener(PRACTICE_UPDATED, sync);
      window.removeEventListener('storage', sync);
      window.removeEventListener('focus', sync);
    };
  }, []);
  const done = state.days[today];
  const active = state.active;
  const days = Object.keys(state.days).sort();
  const due = Object.values(state.words).filter(word => word.dueOn <= today).length;
  const week = Array.from({ length: 7 }, (_, i) => addPracticeDays(today, i - 6));
  const title = done ? 'Хороший шаг. До завтра!' : active ? 'Продолжим с твоего места.' : days.length ? 'Буквы складываются в слова.' : 'Первое слово — уже сегодня.';

  return (
    <section className="practice-home" aria-labelledby="practice-home-title" aria-busy={!ready}>
      <div className="practice-home-heading"><p className="practice-eyebrow">Твоя практика чтения</p><span>ქართული · грузинский</span></div>
      <div className="practice-home-hero">
        <div className="practice-home-copy">
          <p className="practice-eyebrow">{done ? 'Сегодня готово' : active ? 'Занятие сохранено' : 'Маленькое занятие на сегодня'}</p>
          <h1 id="practice-home-title">{title}</h1>
          <p className="practice-home-description">{done ? 'Короткая проверка чтения завершена. Завтра здесь будет следующая практика.' : active ? 'Вернись к чтению с того места, где остановилась практика.' : due ? 'Вернёмся к сочетаниям букв, которые пора повторить, и почитаем дальше.' : 'Отдельные буквы станут словами. Разбери пять карточек и попробуй прочитать без подсказки.'}</p>
          <Link className="practice-primary" href="/practice" onClick={() => trackEvent('open_reading_practice_click', { source: 'practice_home', returning: days.length > 0, resume: !!active })}>{done ? 'Посмотреть результат' : active ? 'Продолжить чтение →' : 'Начать читать →'}</Link>
          {!done && <span className="practice-home-caption">{active ? `${active.learned} из ${active.cardIds.length} карточек разобрано · ${active.answers.length} ответов` : 'До 5 карточек · буквы, чтение, проверка'}</span>}
        </div>
        <div className="practice-home-art" aria-hidden="true"><span className="practice-art-top">ა + ი</span><span className="practice-art-word">აი</span><span className="practice-art-meaning">а + и → аи</span><span className="practice-art-bottom">от букв к чтению</span></div>
      </div>
      <div className="practice-week">
        <div className="practice-week-copy"><h2>Твоя неделя</h2><p>{days.length ? `Дней с практикой чтения: ${days.length}` : 'Даже одно короткое занятие — уже начало.'}</p></div>
        <ol className="practice-week-days" aria-label="Занятия за последние семь дней">{week.map(day => {
          const date = new Date(`${day}T12:00:00`);
          const complete = !!state.days[day];
          return <li key={day} className={`${day === today ? 'is-today' : ''} ${complete ? 'is-complete' : ''}`} aria-label={`${date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}: ${complete ? 'занятие завершено' : day === today ? 'сегодня' : 'без занятия'}`}><span>{date.toLocaleDateString('ru-RU', { weekday: 'short' })}</span><span className="practice-day-dot">{complete ? '✓' : date.getDate()}</span></li>;
        })}</ol>
      </div>
    </section>
  );
}
