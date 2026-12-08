import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';

export const metadata:Metadata={title:'Панкейки от сванской бабушки · Deda',description:'Маленький секрет Deda: пышные панкейки на греческом йогурте.',alternates:{canonical:'/pancakes'}};

export default function PancakesPage(){return <article className="legal-page recipe-page">
  <Link href="/" className="ui-text-link">← Deda</Link>
  <header className="recipe-heading"><div><p className="ui-kicker">Ты нашёл пасхалку</p><h1>Панкейки от сванской бабушки</h1><p>Пышные, на греческом йогурте. Пока сковорода греется — можно выучить ещё одну букву.</p><span className="recipe-meta">20 минут · 2 порции · около 10–12 панкейков</span></div><Image src="/images/grandmother-pancakes.webp" width={210} height={140} alt="Бабушка печёт панкейки"/></header>
  <h2>Что понадобится</h2>
  <ul className="recipe-ingredients">
    <li>2 баночки греческого йогурта по 150 г — всего 300 г</li>
    <li>1 яйцо</li>
    <li>10–12 ст. л. муки с небольшой горкой</li>
    <li>1 ст. л. сахара</li>
    <li>1½ ч. л. разрыхлителя</li>
    <li>1 ст. л. растительного масла и немного для сковороды</li>
    <li>Щепотка соли</li>
  </ul>
  <h2>Как приготовить</h2>
  <ol className="recipe-directions">
    <li>Размешай яйцо с сахаром и солью. Добавь йогурт и масло.</li>
    <li>Смешай 10 ложек муки с разрыхлителем и вмешай в йогурт. Если тесто жидкое, добавь ещё немного муки: оно должно медленно спадать с ложки. Долго не перемешивай. Дай постоять 5 минут.</li>
    <li>Разогрей сковороду на умеренно слабом огне и смажь тонким слоем масла. На один панкейк — примерно 1–1½ ложки теста.</li>
    <li>Пеки 2–3 минуты, пока края не станут матовыми и сверху не появятся пузырьки. Переверни и пеки ещё 1–2 минуты. Середина должна пропечься; при необходимости убавь огонь и подержи подольше.</li>
  </ol>
  <p>С мёдом, ягодами или ещё ложкой йогурта. გემრიელად მიირთვი — приятного аппетита!</p>
  <Link href="/study/all" className="ui-button ui-button-primary">Вернуться к чтению</Link>
</article>;}
