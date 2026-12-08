import Image from 'next/image';
import { getSiteUrl } from '@/lib/seo';
import LandingAlphabet from './LandingAlphabet';
import LandingPracticeStart from './LandingPracticeStart';

export default function ReadingLanding() {
  const jsonLd = [
    {'@context':'https://schema.org','@type':'WebSite',name:'Deda',url:getSiteUrl(),inLanguage:'ru'},
    {'@context':'https://schema.org','@type':['WebApplication','LearningResource'],name:'Deda',applicationCategory:'EducationalApplication',operatingSystem:'Web',inLanguage:'ru',teaches:['грузинский алфавит','чтение по-грузински'],description:'Учимся читать грузинское письмо: от букв к словам и коротким строкам.'},
  ];
  return <div className="reading-landing alphabet-first-home">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(jsonLd)}}/>
    <section className="landing-reader-hero">
      <div className="landing-reader-copy">
        <p className="ui-kicker">Грузинский с самого начала</p>
        <h1>И вдруг —<br/><span>ты читаешь</span></h1>
        <p className="landing-reader-description">меню, вывески и чеки на грузинском</p>
      </div>
      <section id="landing-alphabet" className="homepage-alphabet" aria-labelledby="homepage-alphabet-title">
        <div className="native-voice-badge">
          <Image className="alphabet-grandmother" src="/images/grandmother-pancakes.webp" width={210} height={140} sizes="(max-width: 700px) 130px, 210px" loading="eager" alt="" aria-hidden="true"/>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/><path d="M15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
          <span>Живой голос из Сванетии</span>
        </div>
        <div className="homepage-alphabet-heading"><h2 id="homepage-alphabet-title">Грузинский алфавит</h2></div>
        <LandingAlphabet showTransliterationSwitch/>
      </section>
      <div className="home-reading-start">
        <ol className="home-reading-steps" role="list">
          <li>Карточки с чтением и переводом.</li>
          <li>Новые буквы появляются постепенно.</li>
          <li>Игра в «Блоки»: прочитай слово и выбери верный перевод, чтобы получить фигуры.</li>
        </ol>
        <LandingPracticeStart/>
        <span className="home-reading-meta">Без регистрации · Вернёшься — продолжишь с той же карточки</span>
      </div>
    </section>
    <Image className="home-mountain-signature" src="/images/ushba-reference.webp" width={1400} height={820} sizes="(max-width: 700px) 380px, 720px" priority alt="" aria-hidden="true"/>
  </div>;
}
