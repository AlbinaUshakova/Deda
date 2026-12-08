import Link from 'next/link';
import LandingAlphabet from './LandingAlphabet';
import LandingPracticeStart from './LandingPracticeStart';
import LetterDiscovery from './LetterDiscovery';

const questions = [
  { question:'Нужно ли уже знать грузинский?',answer:'Нет. Начни с первого урока: послушай звуки букв, сложи их в короткие слова и постепенно убирай подсказки.' },
  { question:'Здесь учат читать или запоминать слова?',answer:'Главная цель — читать по-грузински. Чтение и перевод видны рядом. Игра помогает закрепить прочитанное.' },
  { question:'Как устроены занятия?',answer:'В курсе девять уроков. Карточки идут подряд, от слов к фразам. Новые буквы появляются постепенно. Место чтения сохраняется в этом браузере.' },
  { question:'Как установить Deda на телефон?',answer:'Открой сайт в браузере, нажми «Поделиться» и выбери «На экран Домой». После этого Deda будет открываться с отдельной иконки.' },
];

export default function ReadingLanding() {
  const jsonLd = [
    {'@context':'https://schema.org','@type':'WebSite',name:'Deda',url:'https://deda-game.vercel.app/',inLanguage:'ru'},
    {'@context':'https://schema.org','@type':'EducationalWebApp',name:'Deda',applicationCategory:'EducationalApplication',operatingSystem:'Web',inLanguage:'ru',teaches:['грузинский алфавит','чтение по-грузински'],description:'Учимся читать грузинское письмо: от букв к словам и коротким строкам.'},
    {'@context':'https://schema.org','@type':'FAQPage',mainEntity:questions.map(item=>({'@type':'Question',name:item.question,acceptedAnswer:{'@type':'Answer',text:item.answer}}))},
  ];
  return <div className="reading-landing">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(jsonLd)}}/>
    <section className="landing-reader-hero">
      <div className="landing-reader-copy"><p className="ui-kicker"><span className="ui-status-dot"/> Грузинский алфавит · с самого начала</p><h1>И вдруг —<br/><span>ты читаешь.</span></h1><p className="landing-reader-description">Научись читать по-грузински. Закрепи в игре.</p><LandingPracticeStart/><div className="landing-reader-meta"><span>Без регистрации</span><span>В своём темпе</span><span>Со звуком букв</span></div><Link href="/lessons" className="ui-text-link">Уроки <span aria-hidden="true">↗</span></Link></div>
      <LetterDiscovery/>
    </section>
    <section id="landing-alphabet" className="landing-alphabet-section"><div className="landing-section-title"><h2>Алфавит со звуком.</h2><p>33 буквы. Нажми и послушай.</p><Link href="/lessons" className="ui-text-link">К урокам →</Link></div><div className="landing-alphabet-demo"><LandingAlphabet/></div></section>
    <section className="landing-reader-faq"><div className="landing-section-title"><p className="ui-kicker">До первого урока</p><h2>Если остались<br/>вопросы.</h2></div><div>{questions.map(item=><details key={item.question}><summary>{item.question}<span aria-hidden="true">+</span></summary><p>{item.answer}</p></details>)}</div></section>

  </div>;
}
