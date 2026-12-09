import Image from 'next/image';
import Link from 'next/link';
import { getSiteUrl } from '@/lib/seo';
import LandingAlphabet, { AlphabetTransliterationSwitch, AlphabetPronunciationNote } from './LandingAlphabet';
import LandingPracticeStart from './LandingPracticeStart';
import SoundIcon from './SoundIcon';

export default function ReadingLanding() {
  const jsonLd = [
    {'@context':'https://schema.org','@type':'WebSite',name:'Deda',url:getSiteUrl(),inLanguage:'ru'},
    {'@context':'https://schema.org','@type':['WebApplication','LearningResource'],name:'Deda',applicationCategory:'EducationalApplication',operatingSystem:'Web',inLanguage:'ru',teaches:['грузинский алфавит','чтение по-грузински'],description:'Учимся читать грузинское письмо: от букв к словам и коротким строкам.'},
  ];
  return <div className="reading-landing alphabet-first-home">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(jsonLd)}}/>
    <section className="landing-reader-hero">
      <div className="homepage-reading-column">
        <div className="landing-reader-copy">
          <p className="ui-kicker">Грузинский с самого начала</p>
          <h1>И вдруг —<br/><span>ты читаешь</span></h1>
          <p className="landing-reader-description">меню, вывески и чеки на грузинском</p>
        </div>
        <div className="home-reading-start">
          <ol className="home-reading-steps" role="list">
            <li><span className="home-step-full">Читай карточки: новые буквы добавляются постепенно</span><span className="home-step-short">Читай карточки с переводом</span></li>
            <li><span className="home-step-full">Закрепляй в «Блоках»: верный перевод даёт фигуры для игры</span><span className="home-step-short">Закрепляй в игре «Блоки»</span></li>
          </ol>
          <LandingPracticeStart/>
          <p className="home-reading-meta">Без регистрации · Продолжишь с того же места</p>
        </div>
      </div>
      <section id="landing-alphabet" className="homepage-alphabet" aria-labelledby="homepage-alphabet-title">
        <div className="homepage-alphabet-intro">
          <Link href="/pancakes" className="grandmother-secret" aria-label="Рецепт панкейков от сванской бабушки" title="Секрет бабушки"><Image className="alphabet-grandmother" src="/images/grandmother-pancakes.webp" width={210} height={140} sizes="(max-width: 760px) 116px, 186px" loading="eager" alt="" aria-hidden="true"/></Link>
          <div className="homepage-alphabet-tools">
            <h2 id="homepage-alphabet-title">Грузинский алфавит</h2>
            <p className="native-voice-badge"><SoundIcon/><span>Нажми на букву — услышишь голос из Сванетии</span></p>
            <AlphabetTransliterationSwitch/>
          </div>
        </div>
        <LandingAlphabet/>
        <AlphabetPronunciationNote/>
      </section>
    </section>
    <div className="home-mountain-scene" aria-hidden="true"/>
  </div>;
}
