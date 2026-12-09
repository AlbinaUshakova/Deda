'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type Job = { callback: () => void; remaining: number; deadline: number; timer?: ReturnType<typeof setTimeout> };

export function useGameClock() {
  const jobs = useRef(new Map<number, Job>());
  const nextId = useRef(0);
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);

  const arm = useCallback((id: number, job: Job) => {
    job.deadline = performance.now() + job.remaining;
    job.timer = setTimeout(() => {
      jobs.current.delete(id);
      job.callback();
    }, job.remaining);
  }, []);

  const scheduleGame = useCallback((callback: () => void, delay: number) => {
    const id = ++nextId.current;
    const job: Job = { callback, remaining: delay, deadline: 0 };
    jobs.current.set(id, job);
    if (!pausedRef.current) arm(id, job);
    return id;
  }, [arm]);

  const cancelGame = useCallback((id: number) => {
    const job = jobs.current.get(id);
    if (job?.timer !== undefined) clearTimeout(job.timer);
    jobs.current.delete(id);
  }, []);

  useEffect(() => {
    const activeJobs = jobs.current;
    const update = (isPaused: boolean) => {
      if (pausedRef.current === isPaused) return;
      pausedRef.current = isPaused;
      setPaused(isPaused);
      activeJobs.forEach((job, id) => {
        if (isPaused) {
          if (job.timer !== undefined) {
            clearTimeout(job.timer);
            job.timer = undefined;
            job.remaining = Math.max(0, job.deadline - performance.now());
          }
        } else arm(id, job);
      });
    };
    const onOverlay = (event: Event) => update(Boolean((event as CustomEvent<{ open: boolean }>).detail?.open));
    window.addEventListener('deda:alphabet-overlay-state', onOverlay);
    update(Boolean(document.querySelector('#game-alphabet[open]')));
    return () => {
      window.removeEventListener('deda:alphabet-overlay-state', onOverlay);
      activeJobs.forEach(job => { if (job.timer !== undefined) clearTimeout(job.timer); });
      activeJobs.clear();
    };
  }, [arm]);

  return { paused, scheduleGame, cancelGame };
}
