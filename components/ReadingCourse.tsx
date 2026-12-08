'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getEpisodesDataSync, getEpisodesDataCached, getReadingLessonTotals, type EpisodesData } from '@/lib/clientContentCache';
import { PRACTICE_UPDATED, readPractice } from '@/lib/practiceStorage';

export default function ReadingCourse() {
  const [data, setData] = useState<EpisodesData>({episodes:[],lettersByEpisode:{}});
  const [readIds, setReadIds] = useState<string[]>([]);
  const totals = getReadingLessonTotals();
  const lessons = data.episodes.filter(lesson => /^ep\d+$/.test(lesson.id));
  const count = (id: string) => Math.min(totals[id] ?? 0, readIds.filter(key => key.startsWith(`${id}:`)).length);
  const read = lessons.reduce((total, lesson) => total + count(lesson.id), 0);
  const total = Object.values(totals).reduce((sum, value) => sum + value, 0);

  useEffect(() => {
    let cancelled = false;
    setData(getEpisodesDataSync());
    getEpisodesDataCached().then(value => { if (!cancelled) setData(value); }).catch(() => {});
    const update = () => setReadIds(Object.keys(readPractice().words));
    update();
    window.addEventListener(PRACTICE_UPDATED, update);
    window.addEventListener('storage', update);
    window.addEventListener('focus', update);
    return () => { cancelled = true; window.removeEventListener(PRACTICE_UPDATED, update); window.removeEventListener('storage', update); window.removeEventListener('focus', update); };
  }, []);

  return <div className="course-workspace simple-course">
    <div className="course-page-heading"><div><p className="ui-kicker">Грузинский с нуля</p><h1>От букв — к чтению.</h1></div></div>
    <section className="course-current"><div className="course-current-copy"><div className="course-current-progress"><span>Прочитано {read} / {total}</span><div role="progressbar" aria-label="Прочитанные карточки" aria-valuemin={0} aria-valuemax={total} aria-valuenow={read}><span style={{width:`${read / total * 100}%`}} /></div></div><div className="simple-course-actions"><Link href="/study/all" className="ui-button ui-button-primary">Читать →</Link><Link href="/play/all" className="ui-button ui-button-secondary">Играть ↗</Link></div></div></section>
    <div className="course-section-heading"><h2>Уроки</h2><span>33 буквы</span></div>
    <div className="course-lesson-grid">{lessons.map((lesson,index) => <Link key={lesson.id} href={{pathname:'/study/'+lesson.id}} className="course-lesson"><div className="course-lesson-top"><span className="course-lesson-number">{String(index+1).padStart(2,'0')}</span>{count(lesson.id) === totals[lesson.id] && <span className="course-lesson-status">Прочитан</span>}</div><h3>Урок {index+1}</h3><p className="course-lesson-letters" lang="ka">{(data.lettersByEpisode[lesson.id] ?? []).join(' ')}</p><div className="course-lesson-footer"><span>{count(lesson.id)} / {totals[lesson.id] ?? 35}</span><span>↗</span></div></Link>)}</div>
    <div className="simple-course-extras"><Link href="/study/favorites">☆ Избранное</Link><Link href="/reader">Тексты →</Link></div>
  </div>;
}
