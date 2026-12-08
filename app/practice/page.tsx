import { redirect } from 'next/navigation';

export default function PracticePage({ searchParams }: { searchParams: { lesson?: string } }) {
  const lesson = /^ep[1-9]$/.test(searchParams.lesson ?? '') ? searchParams.lesson : 'all';
  redirect(`/study/${lesson}`);
}
