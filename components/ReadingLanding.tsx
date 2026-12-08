import { getSiteUrl } from '@/lib/seo';
import LandingAlphabet from './LandingAlphabet';
import LandingPracticeStart from './LandingPracticeStart';
import LetterDiscovery from './LetterDiscovery';

export default function ReadingLanding() {
  const jsonLd = [
    {'@context':'https://schema.org','@type':'WebSite',name:'Deda',url:getSiteUrl(),inLanguage:'ru'},
    {'@context':'https://schema.org','@type':['WebApplication','LearningResource'],name:'Deda',applicationCategory:'EducationalApplication',operatingSystem:'Web',inLanguage:'ru',teaches:['грузинский алфавит','чтение по-грузински'],description:'Учимся читать грузинское письмо: от букв к словам и коротким строкам.'},

  ];
  return <div className="reading-landing">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(jsonLd)}}/>
    <section className="landing-reader-hero">
      <div className="landing-reader-copy"><p className="ui-kicker"><span className="ui-status-dot"/> Грузинский алфавит · с самого начала</p><h1>И вдруг —<br/><span>ты читаешь.</span></h1><p className="landing-reader-description">Научись читать по-грузински: от первых букв до слов и коротких фраз.<span className="landing-reader-joke">Даже чек в грузинском ресторане. Раньше была понятна только сумма.</span></p><LandingPracticeStart/><div className="landing-reader-meta"><span>Без регистрации</span><span>В своём темпе</span><span>Со звуком букв</span></div></div>
      <LetterDiscovery/>
    </section>
    <section className="landing-simple-method" aria-label="Как работает Deda"><article><span>01</span><h2>Слушай буквы</h2><p>Узнавай их форму и звук. Новые буквы появляются постепенно.</p></article><article><span>02</span><h2>Читай</h2><p>Слова переходят во фразы. Чтение и перевод всегда рядом.</p></article><article><span>03</span><h2>Закрепляй в игре</h2><p>Верный ответ — новые фигуры для поля. Собирай ряды и повторяй слова между ходами.</p></article></section>
    <section id="landing-alphabet" className="landing-alphabet-section"><div className="landing-section-title"><h2>Алфавит со звуком.</h2><p>33 буквы. Нажми и послушай.</p><LandingPracticeStart/></div><div className="landing-alphabet-demo"><LandingAlphabet/></div></section>

  </div>;
}
