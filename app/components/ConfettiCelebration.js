'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

const Confetti = dynamic(() => import('react-confetti'), { ssr: false });

const CONFETTI_STYLE = {
  position: 'fixed',
  inset: 0,
  pointerEvents: 'none',
  zIndex: 50,
};

function getViewportSize() {
  return {
    width: window.innerWidth,
    height: window.innerHeight,
  };
}

/**
 * Ilha de cliente isolada para carregar e executar o confete apenas após a hidratação,
 * respeitando prefers-reduced-motion e desmontando ao final da animação.
 */
export default function ConfettiCelebration() {
  const [viewport, setViewport] = useState(null);
  const [completed, setCompleted] = useState(false);

  const handleComplete = useCallback(() => {
    setCompleted(true);
  }, []);

  useEffect(() => {
    if (completed) return undefined;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) return undefined;

    let rafId = null;
    let cancelled = false;

    const updateViewport = () => {
      if (cancelled) return;
      const next = getViewportSize();
      setViewport((prev) =>
        prev && prev.width === next.width && prev.height === next.height
          ? prev
          : next
      );
    };

    const handleResize = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        updateViewport();
      });
    };

    const scheduleIdle =
      typeof window.requestIdleCallback === 'function'
        ? (cb) => window.requestIdleCallback(cb, { timeout: 300 })
        : (cb) => window.setTimeout(cb, 1);

    const cancelIdle =
      typeof window.cancelIdleCallback === 'function'
        ? (id) => window.cancelIdleCallback(id)
        : (id) => window.clearTimeout(id);

    const idleId = scheduleIdle(() => {
      updateViewport();
      window.addEventListener('resize', handleResize, { passive: true });
    });

    return () => {
      cancelled = true;
      cancelIdle(idleId);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('resize', handleResize);
    };
  }, [completed]);

  if (completed || !viewport) {
    return null;
  }

  return (
    <Confetti
      width={viewport.width}
      height={viewport.height}
      numberOfPieces={viewport.width < 640 ? 150 : 300}
      recycle={false}
      onConfettiComplete={handleComplete}
      style={CONFETTI_STYLE}
    />
  );
}
