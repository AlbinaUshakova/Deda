'use client';

import { useEffect, useState } from 'react';
import { geLetterAudioMap } from '@/lib/georgianAlphabet';
import { playLetterAudio } from '@/lib/playLetterAudio';
import { getSettings, setSettings } from '@/lib/settings';
import { geLetterToHint, type TransliterationMode } from '@/lib/transliteration';

function useAlphabetMode() {
  const [mode,setMode] = useState<TransliterationMode>('ru');
  useEffect(()=>{
    const update=()=>setMode(getSettings().transliterationMode);
    update(); window.addEventListener('deda:settings-updated',update);
    return ()=>window.removeEventListener('deda:settings-updated',update);
  },[]);
  return mode;
}

export function AlphabetTransliterationSwitch() {
  const mode = useAlphabetMode();
  return <div className="alphabet-transliteration-control">
    <div className="alphabet-transliteration" role="group" aria-label="Транскрипция">
      <button type="button" aria-pressed={mode==='ru'} onClick={()=>setSettings({transliterationMode:'ru'})}>Кириллица</button>
      <button type="button" aria-pressed={mode==='latin'} onClick={()=>setSettings({transliterationMode:'latin'})}>Латиница</button>
    </div>
  </div>;
}

export function AlphabetPronunciationNote() {
  const mode=useAlphabetMode();
  return <p className="alphabet-pronunciation-note">’ — резкий звук, без выдоха{mode==='ru' && <span>«Къ» и «хь» — условно. Точный звук — в озвучке.</span>}</p>;
}

export default function LandingAlphabet() {
  const mode = useAlphabetMode();
  const [playing,setPlaying] = useState<string | null>(null);
  const [error,setError] = useState(false);
  return <div>
    <div className="sound-alphabet-grid">{Object.keys(geLetterAudioMap).map(letter=><button key={letter} type="button" className={playing===letter?'is-playing':''} aria-label={`Озвучить букву ${letter}`} onClick={()=>{setPlaying(letter);setError(false);void playLetterAudio({audioSrc:geLetterAudioMap[letter],fallbackText:letter,onEnd:()=>setPlaying(null),onError:()=>{setPlaying(null);setError(true);}});}}><span lang="ka">{letter}</span><small>{geLetterToHint(letter,mode)}</small></button>)}</div>{error&&<p className="step-error" role="status">Звук пока недоступен.</p>}</div>;
}
