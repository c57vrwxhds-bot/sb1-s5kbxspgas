'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    router.push('/chat');
  }, [router]);

  return (
    <div className="flex items-center justify-center h-screen bg-zinc-950">
      <div className="text-zinc-100 text-lg">Loading...</div>
    </div>
  );
}
