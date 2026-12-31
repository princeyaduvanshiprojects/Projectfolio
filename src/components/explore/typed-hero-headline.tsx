"use client";

import * as React from "react";

// Plays once per full page load; avoids re-animating on SPA route switches or filter updates
let heroAnimationPlayed = false;

const LINE_ONE_WORDS = [
  { text: "Your", delay: "60ms" },
  { text: "Projects", delay: "180ms" },
  { text: "Deserve", delay: "300ms" },
];

export function TypedHeroHeadline() {
  const [shouldAnimate] = React.useState(() => !heroAnimationPlayed);

  React.useEffect(() => {
    heroAnimationPlayed = true;
  }, []);

  return (
    <h1 className="text-balance text-4xl font-bold tracking-[-0.035em] text-text-main sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
      {/* Line 1 */}
      <span className="block">
        {LINE_ONE_WORDS.map((word, index) => (
          <React.Fragment key={word.text}>
            {index > 0 && " "}
            <span
              className={shouldAnimate ? "pf-hero-word" : "inline-block"}
              style={shouldAnimate ? { animationDelay: word.delay } : undefined}
            >
              {word.text}
            </span>
          </React.Fragment>
        ))}
      </span>

      {/* Line 2 — continuous sky-to-teal gradient across independently animated words */}
      <span className="block">
        <span
          className={`${shouldAnimate ? "pf-hero-word " : "inline-block "}bg-gradient-to-r from-[#0284c7] to-[#0588b8] bg-clip-text text-transparent dark:from-[#2db9fa] dark:to-[#27c0ec]`}
          style={shouldAnimate ? { animationDelay: "420ms" } : undefined}
        >
          the
        </span>{" "}
        <span
          className={`${shouldAnimate ? "pf-hero-word-spotlight " : "inline-block "}bg-gradient-to-r from-[#0588b8] to-[#0d9488] bg-clip-text text-transparent dark:from-[#27c0ec] dark:to-[#14d8c0]`}
          style={shouldAnimate ? { animationDelay: "560ms" } : undefined}
        >
          Spotlight.
        </span>
      </span>
    </h1>
  );
}
