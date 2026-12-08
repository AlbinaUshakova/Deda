'use client';

import { useEffect, useId, useState } from 'react';
import DiscoverySignal from './DiscoverySignal';
import { playLetterAudio, stopLetterAudioPlayback } from '@/lib/playLetterAudio';
import { geLetterAudioMap } from '@/lib/georgianAlphabet';

export default function LetterDiscovery() {
  const [discovered, setDiscovered] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const resultId = useId();
  useEffect(() => () => stopLetterAudioPlayback(), []);

  function play(letter: string) {
    setAudioError(false);
    void playLetterAudio({ audioSrc: geLetterAudioMap[letter], fallbackText: letter, onError: () => setAudioError(true) });
  }

  return <div className={`landing-letter-study ${discovered ? 'is-discovered' : ''}`}>
    <div className="letter-study-top"><span className="ui-kicker">Маленькое открытие № 1</span><span>ა + ი</span></div>
    <div className="letter-study-pair">
      <button type="button" aria-label="Послушать букву ა" onClick={() => play('ა')}><span lang="ka">ა</span><small>а</small></button>
      <span className="letter-study-plus" aria-hidden="true">+</span>
      <button type="button" aria-label="Послушать букву ი" onClick={() => play('ი')}><span lang="ka">ი</span><small>и</small></button>
    </div>
    <div className="letter-study-rule"><span/><span>А если вместе?</span><span/></div>
    <div className="letter-study-result" id={resultId} role="status" aria-live="polite">
      <span lang={discovered ? 'ka' : undefined} className={discovered ? 'discovery-word' : 'discovery-question'}>{discovered ? 'აი' : '?'}</span>
      <div>{discovered ? <><DiscoverySignal/><strong>аи · «вот»</strong><span>Две буквы. И уже слово.</span></> : <><strong>Две буквы…</strong><span>Послушай их по отдельности, а потом сложи.</span></>}</div>
    </div>
    <div className="letter-study-bottom"><span>Буква → слово → твоё открытие</span><button type="button" aria-expanded={discovered} aria-controls={resultId} onClick={() => setDiscovered(value => !value)}>{discovered ? 'Ещё раз ↺' : 'Сложить буквы →'}</button></div>
    {audioError && <p className="step-error" role="status">Звук пока не включился. Под буквами есть подсказки чтения.</p>}
  </div>;
}
