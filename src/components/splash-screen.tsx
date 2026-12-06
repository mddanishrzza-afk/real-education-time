"use client";

import { useEffect, useRef, useState } from "react";

const SPLASH_SESSION_KEY = "ret_splash_shown";
const PENDING_CLASS = "ret-splash-pending";
const BRAND_LETTERS = "REAL STUDY".split("");

export function SplashScreen() {
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    try {
      if (sessionStorage.getItem(SPLASH_SESSION_KEY) === "1") {
        document.documentElement.classList.remove(PENDING_CLASS);
        return;
      }
      sessionStorage.setItem(SPLASH_SESSION_KEY, "1");
    } catch {
      document.documentElement.classList.remove(PENDING_CLASS);
      return;
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const timer = window.setTimeout(() => {
      setReducedMotion(prefersReduced);
      setVisible(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!visible) return;

    // Overlay is now mounted in the DOM; safe to remove pre-paint pending class.
    document.documentElement.classList.remove(PENDING_CLASS);

    // Prevent keyboard focus & screen-reader interaction with underlying content.
    const siblings = Array.from(document.body.children).filter(
      (el) => !el.hasAttribute("data-splash-root"),
    );
    const previouslyInert = siblings.map((el) => el.hasAttribute("inert"));
    siblings.forEach((el) => el.setAttribute("inert", ""));

    const exitDelay = reducedMotion ? 100 : 1400;
    const hideDelay = reducedMotion ? 150 : 1800;

    const exitTimer = window.setTimeout(() => setExiting(true), exitDelay);
    const hideTimer = window.setTimeout(() => setVisible(false), hideDelay);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(hideTimer);
      siblings.forEach((el, idx) => {
        if (!previouslyInert[idx]) el.removeAttribute("inert");
      });
      document.documentElement.classList.remove(PENDING_CLASS);
    };
  }, [visible, reducedMotion]);

  if (!visible) return null;

  return (
    <div
      data-splash-root="true"
      role="status"
      aria-live="polite"
      aria-label="Loading Real Study"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#000e30] px-6 text-white transition-opacity ${
        reducedMotion ? "duration-0" : "duration-[400ms]"
      } ${exiting ? "pointer-events-none opacity-0" : "opacity-100"}`}
    >
      <div className="relative flex flex-col items-center">
        <div
          aria-hidden="true"
          className="absolute -top-4 size-28 rounded-full bg-blue-500/35 blur-2xl"
          style={{ animation: reducedMotion ? "none" : "splash-glow-in 700ms ease-out forwards" }}
        />

        <img
          src="/icons/icon-192.png"
          alt=""
          aria-hidden="true"
          width={76}
          height={76}
          className="relative rounded-2xl shadow-lg ring-1 ring-white/15"
          style={{ animation: reducedMotion ? "none" : "splash-icon-in 500ms cubic-bezier(0.16, 1, 0.3, 1) forwards" }}
        />

        <h1
          className="mt-6 flex items-center justify-center text-2xl font-black tracking-[0.22em] text-white sm:text-3xl"
          aria-label="REAL STUDY"
        >
          {BRAND_LETTERS.map((char, idx) => (
            <span
              key={idx}
              aria-hidden="true"
              className={char === " " ? "w-2.5" : reducedMotion ? "inline-block" : "inline-block opacity-0"}
              style={
                char === " " || reducedMotion
                  ? undefined
                  : {
                      animation: "splash-letter-in 380ms cubic-bezier(0.16, 1, 0.3, 1) forwards",
                      animationDelay: `${260 + idx * 42}ms`,
                    }
              }
            >
              {char}
            </span>
          ))}
        </h1>

        <p
          className={`mt-2.5 text-xs font-semibold tracking-[0.18em] text-blue-200/80 sm:text-sm ${
            reducedMotion ? "" : "opacity-0"
          }`}
          style={{ animation: reducedMotion ? "none" : "splash-fade-up 450ms ease-out 720ms forwards" }}
        >
          Learn • Practice • Improve
        </p>
      </div>
    </div>
  );
}
