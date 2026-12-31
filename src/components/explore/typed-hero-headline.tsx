"use client";

import * as React from "react";

const LINE_ONE = "Your Projects Deserve";
const LINE_TWO = "the Spotlight.";
const TOTAL_CHARS = LINE_ONE.length + LINE_TWO.length;

// Plays once per full page load; avoids re-typing on SPA route switches or filter updates
let heroTypingCompleted = false;

export function TypedHeroHeadline() {
  const [count, setCount] = React.useState(() => (heroTypingCompleted ? TOTAL_CHARS : 0));
  const [isDone, setIsDone] = React.useState(() => heroTypingCompleted);

  React.useEffect(() => {
    if (heroTypingCompleted) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      const reducedTimer = setTimeout(() => {
        heroTypingCompleted = true;
        setCount(TOTAL_CHARS);
        setIsDone(true);
      }, 0);
      return () => clearTimeout(reducedTimer);
    }

    let index = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    function tick() {
      index += 1;
      setCount(index);

      if (index >= TOTAL_CHARS) {
        heroTypingCompleted = true;
        setIsDone(true);
        return;
      }

      // Brief natural pause between the two lines
      const delay = index === LINE_ONE.length ? 220 : 52;
      timer = setTimeout(tick, delay);
    }

    timer = setTimeout(tick, 180);

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, []);

  const lineOneText = LINE_ONE.slice(0, Math.min(count, LINE_ONE.length));
  const lineTwoCount = Math.max(0, count - LINE_ONE.length);
  const lineTwoText = LINE_TWO.slice(0, lineTwoCount);
  const showCaretOnLineOne = count < LINE_ONE.length;
  const showCaretOnLineTwo = count >= LINE_ONE.length;

  return (
    <h1 className="text-balance text-4xl font-bold tracking-[-0.035em] text-text-main sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
      {/* Accessible & SEO full headline text */}
      <span className="sr-only">
        {LINE_ONE} {LINE_TWO}
      </span>

      {/* Line 1 — reserve exact dimensions to prevent layout shift */}
      <span aria-hidden="true" className="block">
        <span className="relative inline-block">
          <span className="invisible select-none">{LINE_ONE}</span>
          <span className="absolute inset-0 whitespace-pre-wrap text-left sm:whitespace-nowrap">
            {lineOneText}
            {showCaretOnLineOne && (
              <span className="ml-0.5 inline-block h-[0.86em] w-[3px] rounded-full bg-text-main align-[-0.08em] animate-pf-caret" />
            )}
          </span>
        </span>
      </span>

      {/* Line 2 — sky-to-teal gradient with matching blinking caret */}
      <span aria-hidden="true" className="block">
        <span className="relative inline-block">
          <span className="invisible select-none">{LINE_TWO}</span>
          <span className="absolute inset-0 whitespace-pre-wrap text-left sm:whitespace-nowrap">
            <span className="bg-gradient-to-r from-[#0284c7] to-[#0d9488] bg-clip-text text-transparent dark:from-[#2db9fa] dark:to-[#14d8c0]">
              {lineTwoText}
            </span>
            {showCaretOnLineTwo && (
              <span
                className={
                  isDone
                    ? "ml-0.5 inline-block h-[0.86em] w-[3px] rounded-full bg-[#0d9488] dark:bg-[#14d8c0] align-[-0.08em] animate-pf-caret"
                    : "ml-0.5 inline-block h-[0.86em] w-[3px] rounded-full bg-[#0284c7] dark:bg-[#2db9fa] align-[-0.08em] animate-pf-caret"
                }
              />
            )}
          </span>
        </span>
      </span>
    </h1>
  );
}
