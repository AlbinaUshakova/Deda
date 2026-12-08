import Link from 'next/link';
import LandingAlphabet from './LandingAlphabet';
import LandingPracticeStart from './LandingPracticeStart';
import LetterDiscovery from './LetterDiscovery';

const questions = [
  { question:'Нужно ли уже знать грузинский?',answer:'Нет. Начни с первого урока: послушай звуки букв, сложи их в короткие слова и постепенно убирай подсказки.' },
  { question:'Здесь учат читать или запоминать слова?',answer:'Главная цель — читать по-грузински. Значения слов помогают понимать прочитанное, но открывать перевод необязательно.' },
  { question:'Как устроены занятия?',answer:'В курсе девять уроков. Каждый можно проходить короткими шагами по пять карточек. Прогресс сохраняется в этом браузере.' },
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
      <div className="landing-reader-copy"><p className="ui-kicker"><span className="ui-status-dot"/> Грузинский алфавит · с самого начала</p><h1>И вдруг —<br/><span>ты читаешь.</span></h1><p className="landing-reader-description">Сначала — незнакомые знаки. Потом — первое слово. Учись читать по-грузински и узнавай знакомые буквы на вывесках, в меню и вокруг себя.</p><LandingPracticeStart/><div className="landing-reader-meta"><span>Без регистрации</span><span>В своём темпе</span><span>Со звуком букв</span></div><Link href="/lessons" className="ui-text-link">Посмотреть весь маршрут <span aria-hidden="true">↗</span></Link></div>
      <LetterDiscovery/>
    </section>
    <section className="landing-how"><div className="landing-section-title"><p className="ui-kicker">Небольшие шаги, понятный маршрут</p><h2>Сначала буквы.<br/>Потом они складываются.</h2></div><div className="landing-method-grid">{[
      {number:'01',title:'Узнаём буквы',copy:'Смотри на форму и слушай звук. В каждом уроке — небольшая группа новых букв.',sample:'ა   ი   ს'},
      {number:'02',title:'Начинаем читать',copy:'Складывай знакомые буквы в слова. Сначала с подсказкой, затем без неё.',sample:'აი  →  ია'},
      {number:'03',title:'Проверяем себя',copy:'Пробуй читать самостоятельно. Закрепляй чтение в короткой проверке или игре.',sample:'სია'},
    ].map(item=><article key={item.number}><span className="ui-kicker">{item.number}</span><div className="landing-method-sample" lang="ka">{item.sample}</div><h3>{item.title}</h3><p>{item.copy}</p></article>)}</div></section>
    <section id="landing-alphabet" className="landing-alphabet-section"><div className="landing-section-title"><p className="ui-kicker">Познакомимся?</p><h2>33 буквы.<br/>Совсем другой рисунок.</h2><p>Нажми на любую букву и послушай её звук. Учить всё сразу не нужно — буквы будут появляться по порядку в уроках.</p><Link href="/lessons" className="ui-text-link">К урокам →</Link></div><div className="landing-alphabet-demo"><LandingAlphabet/></div></section>
    <section className="landing-reader-faq"><div className="landing-section-title"><p className="ui-kicker">До первого урока</p><h2>Если остались<br/>вопросы.</h2></div><div>{questions.map(item=><details key={item.question}><summary>{item.question}<span aria-hidden="true">+</span></summary><p>{item.answer}</p></details>)}</div></section>
    <section className="landing-final-cta"><span lang="ka">აი</span><div><h2>Первое слово ближе,<br/>чем кажется.</h2><p>Начни с двух букв. Остальное — по шагам.</p></div><LandingPracticeStart/></section>
  </div>;
}
