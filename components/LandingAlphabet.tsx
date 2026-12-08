'use client';

import { useEffect, useState } from 'react';
import { geLetterAudioMap } from '@/lib/georgianAlphabet';
import { playLetterAudio } from '@/lib/playLetterAudio';
import { getSettings } from '@/lib/settings';
import { geLetterToHint, type TransliterationMode } from '@/lib/transliteration';

export default function LandingAlphabet({decoration}:{decoration?:React.ReactNode}) {
  const [mode,setMode] = useState<TransliterationMode>('ru');
  const [playing,setPlaying] = useState<string | null>(null);
  const [error,setError] = useState(false);
  useEffect(()=>{
    const update=()=>setMode(getSettings().transliterationMode);
    update(); window.addEventListener('deda:settings-updated',update);
    return ()=>window.removeEventListener('deda:settings-updated',update);
  },[]);
  return <div><div className="sound-alphabet-grid">{Object.keys(geLetterAudioMap).map(letter=><button key={letter} type="button" className={playing===letter?'is-playing':''} aria-label={`Озвучить букву ${letter}`} onClick={()=>{setPlaying(letter);setError(false);void playLetterAudio({audioSrc:geLetterAudioMap[letter],fallbackText:letter,onEnd:()=>setPlaying(null),onError:()=>{setPlaying(null);setError(true);}});}}><span lang="ka">{letter}</span><small>{geLetterToHint(letter,mode)}</small></button>)}{decoration && <div className="alphabet-decoration" aria-hidden="true">{decoration}</div>}</div>{error&&<p className="step-error" role="status">Звук пока недоступен.</p>}</div>;
}
