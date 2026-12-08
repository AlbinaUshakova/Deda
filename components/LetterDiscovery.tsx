'use client';

import { useEffect, useState } from 'react';
import DiscoverySignal from './DiscoverySignal';
import { playLetterAudio, stopLetterAudioPlayback } from '@/lib/playLetterAudio';
import { geLetterAudioMap } from '@/lib/georgianAlphabet';

export default function LetterDiscovery() {
  const [audioError, setAudioError] = useState(false);
  useEffect(() => () => stopLetterAudioPlayback(), []);
  function play(letter: string) {
    setAudioError(false);
    void playLetterAudio({ audioSrc: geLetterAudioMap[letter], fallbackText: letter, onError: () => setAudioError(true) });
  }
  return <div className="landing-letter-study is-discovered">
    <div className="letter-study-top"><span className="ui-kicker">Первое слово</span><span>ა + ი</span></div>
    <div className="letter-study-pair">
      <button type="button" aria-label="Послушать букву ა" onClick={() => play('ა')}><span lang="ka">ა</span><small>а</small></button>
      <span className="letter-study-plus" aria-hidden="true">+</span>
      <button type="button" aria-label="Послушать букву ი" onClick={() => play('ი')}><span lang="ka">ი</span><small>и</small></button>
    </div>
    <div className="letter-study-rule"><span/><span aria-hidden="true">↓</span><span/></div>
    <div className="letter-study-result"><span lang="ka" className="discovery-word">აი</span><div><DiscoverySignal/><strong>аи · «вот»</strong></div></div>
    {audioError && <p className="step-error" role="status">Звук пока недоступен.</p>}
  </div>;
}
