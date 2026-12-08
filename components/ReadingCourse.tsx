'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getEpisodesDataCached, getEpisodesDataSync, getReadingLessonTotals } from '@/lib/clientContentCache';
import { getLocalProgress, loadProgressMapCached, type ProgressMap } from '@/lib/supabase';
import { getSettings } from '@/lib/settings';
import { emptyPractice, practiceDate, type PracticeState } from '@/lib/practice';
import { PRACTICE_UPDATED, readPractice } from '@/lib/practiceStorage';
import { geLetterAudioMap } from '@/lib/georgianAlphabet';
import { geLetterToHint, type TransliterationMode } from '@/lib/transliteration';
import { playLetterAudio } from '@/lib/playLetterAudio';
import { trackEvent } from '@/lib/analytics';

type Lesson = { id: string; title: string };

export default function ReadingCourse() {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [letters, setLetters] = useState<Record<string, string[]>>({});
  const [practice, setPractice] = useState<PracticeState>(emptyPractice);
  const [progress, setProgress] = useState<ProgressMap>({});
  const [target, setTarget] = useState(25);
  const [readingMode, setReadingMode] = useState<TransliterationMode>('ru');
  const [notice, setNotice] = useState('');
  const [today, setToday] = useState('');
  const totals = getReadingLessonTotals();

  useEffect(() => {
    let cancelled = false;
    const settings = () => { const value = getSettings(); setTarget(value.lessonTargetScore); setReadingMode(value.transliterationMode); };
    const local = () => {
      setPractice(readPractice());
      setToday(practiceDate());
      settings();
      const map: ProgressMap = {};
      getLocalProgress().forEach(row => { map[row.episodeId] = Math.max(map[row.episodeId] ?? 0, row.best); });
      setProgress(map);
    };
    local();
    const initial = getEpisodesDataSync();
    setLessons(initial.episodes.filter(lesson => /^ep\d+$/.test(lesson.id)));
    setLetters(initial.lettersByEpisode);
    getEpisodesDataCached().then(data => {
      if (cancelled) return;
      setLessons(data.episodes.filter(lesson => /^ep\d+$/.test(lesson.id)));
      setLetters(data.lettersByEpisode);
    }).catch(() => {});
    const merged = () => loadProgressMapCached(true).then(value => { if (!cancelled) setProgress(value); }).catch(() => {});
    void merged();
    const update = () => { local(); void merged(); };
    window.addEventListener(PRACTICE_UPDATED, local);
    window.addEventListener('deda:progress-updated', update);
    window.addEventListener('deda:settings-updated', settings);
    window.addEventListener('storage', update);
    window.addEventListener('focus', update);
    return () => {
      cancelled = true;
      window.removeEventListener(PRACTICE_UPDATED, local);
      window.removeEventListener('deda:progress-updated', update);
      window.removeEventListener('deda:settings-updated', settings);
      window.removeEventListener('storage', update);
      window.removeEventListener('focus', update);
    };
  }, []);

  const readCount = (id: string) => Object.keys(practice.words).filter(key => key.startsWith(`${id}:`)).length;
  const complete = (id: string) => readCount(id) >= (totals[id] ?? Infinity) || (progress[id] ?? 0) >= target;
  const unlocked = (index: number) => index === 0 || complete(lessons[index - 1].id) || (progress[lessons[index - 1].id] ?? 0) > 0;
  const activeLessonId = practice.active?.cardIds[0]?.split(':')[0];
  const current = lessons.find(lesson => lesson.id === activeLessonId) ?? lessons.find((lesson, index) => unlocked(index) && !complete(lesson.id)) ?? lessons[0];
  const currentNumber = current ? lessons.findIndex(lesson => lesson.id === current.id) + 1 : 1;
  const currentRead = current ? readCount(current.id) : 0;
  const currentTotal = current ? totals[current.id] ?? 0 : 0;
  const currentLetters = current ? letters[current.id] ?? [] : [];
  const finishedCount = lessons.filter(lesson => complete(lesson.id)).length;
  const step = Math.min(Math.floor(currentRead / 5) + 1, Math.ceil(currentTotal / 5));
  const allReady = lessons.length > 0 && lessons.every((_, index) => unlocked(index));

  return (
    <div className="course-workspace">
      <div className="course-page-heading"><div><p className="ui-kicker">Грузинский · чтение с нуля</p><h1>Буквы обретают смысл.</h1><p>Один маршрут: от первых букв до самостоятельного чтения.</p></div><span className="course-total">{finishedCount} / {lessons.length || 9}<small>уроков пройдено</small></span></div>
      {!current ? <div className="course-current-skeleton" role="status">Загружаем твой урок…</div> : (
        <section className="course-current" aria-labelledby="current-lesson-title">
          <div className="course-current-copy"><p className="ui-kicker">Твой следующий шаг · урок {currentNumber} из {lessons.length}</p><h2 id="current-lesson-title">{currentRead === 0 ? 'Начнём с этих букв.' : 'Продолжим этот урок.'}</h2><p>Короткие шаги по пять карточек — внутри одного урока. Сначала разбираем буквы, затем читаем и проверяем себя.</p><div className="course-current-progress"><span>Урок {currentNumber} · разобрано {currentRead} из {currentTotal} карточек</span><div role="progressbar" aria-label={`Чтение в уроке ${currentNumber}`} aria-valuemin={0} aria-valuemax={currentTotal} aria-valuenow={currentRead}><span style={{width:`${currentTotal ? currentRead / currentTotal * 100 : 0}%`}} /></div></div><Link className="ui-button ui-button-primary" href={{pathname:'/practice',query:{lesson:current.id}}} onClick={() => trackEvent('open_reading_practice_click',{source:'course',episode_id:current.id})}>{activeLessonId ? 'Продолжить шаг' : currentRead ? `Продолжить урок ${currentNumber}` : `Начать урок ${currentNumber}`}<span aria-hidden="true">↗</span></Link><span className="course-step-note">Следующий шаг: {step} из {Math.ceil(currentTotal / 5)} · можно продолжать в своём темпе</span><div className="course-secondary-actions"><Link href={{pathname:'/'+ 'study/' + current.id}}>Все карточки урока</Link><Link href={{pathname:'/'+ 'play/' + current.id}}>Закрепить в игре ↗</Link></div></div>
          <div className="course-letter-panel"><span className="ui-kicker">Буквы урока {currentNumber}</span><div>{currentLetters.map(letter => <button key={letter} type="button" aria-label={`Озвучить букву ${letter}`} onClick={() => { setNotice(''); void playLetterAudio({audioSrc:geLetterAudioMap[letter],fallbackText:letter,onError:()=>setNotice('Звук пока недоступен. Можно пользоваться подсказками чтения.')}); }}><span lang="ka">{letter}</span><small>{geLetterToHint(letter,readingMode)}</small></button>)}</div><p>Нажми на букву и послушай звук.<br/>Из этих букв складываются карточки урока.</p></div>
        </section>
      )}
      <div className="course-section-heading"><div><p className="ui-kicker">Твой маршрут</p><h2>Девять уроков. Один алфавит.</h2></div><span>33 буквы</span></div>
      <div className="course-lesson-grid">{lessons.map((lesson,index) => {
        const opened = unlocked(index);
        const count = readCount(lesson.id);
        const done = complete(lesson.id);
        const isCurrent = lesson.id === current?.id;
        return <Link key={lesson.id} href={{pathname:'/practice',query:{lesson:lesson.id}}} className={`course-lesson ${isCurrent ? 'is-current' : ''} ${!opened ? 'is-locked' : ''}`} aria-disabled={!opened} onClick={event => { if(!opened){event.preventDefault();setNotice(`Урок ${index + 1} откроется после предыдущего: разбери все его карточки или попробуй игру.`);} }}><div className="course-lesson-top"><span className="course-lesson-number">{String(index+1).padStart(2,'0')}</span><span className="course-lesson-status">{done ? 'Пройден' : isCurrent ? 'Сейчас' : opened ? 'Открыт' : 'Позже'}</span></div><h3>Урок {index+1}</h3><p className="course-lesson-letters" lang="ka">{(letters[lesson.id] ?? []).join(' ')}</p><div className="course-lesson-footer"><span>Чтение {count}/{totals[lesson.id] ?? 0}</span><span>{opened ? '↗' : '—'}</span></div>{(progress[lesson.id]??0)>0 && <small className="course-game-score">Игра: {progress[lesson.id]} / {target}</small>}</Link>;
      })}</div>
      <p className="course-notice" role="status">{notice}</p>
      <section className="course-more"><div><h2>Хочется ещё почитать?</h2><p>Сохраняй нужные карточки, повторяй курс целиком или складывай знакомые буквы в короткие тексты.</p></div><div><Link className="ui-button ui-button-secondary" href="/study/favorites">Избранное</Link><Link className="ui-button ui-button-secondary" href="/study/all" aria-disabled={!allReady} onClick={event => { if (!allReady) { event.preventDefault(); setNotice('Режим «Все уроки» откроется, когда будут открыты все девять уроков. Избранное и читалка уже доступны.'); } }}>Все уроки</Link><Link className="ui-button ui-button-secondary" href={{ pathname: '/reader', query: { lesson: current?.id ?? 'ep1' } }}>Читалка ↗</Link></div></section>
      {today && Object.keys(practice.days).length > 0 && <p className="course-activity">{practice.days[today] ? 'Сегодня ты уже практиковалась в чтении. Можно продолжить урок.' : 'Можно вернуться к уроку с того места, где остановилась практика.'}</p>}
    </div>
  );
}
