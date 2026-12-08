import type { Metadata } from 'next';
import LegalPage from '@/components/LegalPage';
import FeedbackPanel from '@/components/FeedbackPanel';
import { siteInfo } from '@/lib/siteInfo';

export const metadata:Metadata={title:'Контакты · Deda',description:'Написать владельцу Deda об ошибке, доступности или своих данных.',alternates:{canonical:'/contact'}};
export default function ContactPage(){return <LegalPage title="Написать нам">
  <p>Вопрос, ошибка, идея или обращение по вашим данным — напишите здесь.</p>
  {siteInfo.operatorName && <p>{siteInfo.operatorName} · <a href={`mailto:${siteInfo.contactEmail}`}>{siteInfo.contactEmail}</a></p>}
  <FeedbackPanel embedded/>
</LegalPage>}
