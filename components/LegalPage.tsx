import Link from 'next/link';
import { siteInfo } from '@/lib/siteInfo';

export default function LegalPage({title,children}:{title:string;children:React.ReactNode}) {
  return <article className="legal-page"><Link href="/" className="ui-text-link">← Deda</Link><header><h1>{title}</h1><p>Обновлено {siteInfo.updated}</p></header>{children}</article>;
}
