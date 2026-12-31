import { useEffect, useRef, useState } from "react";

export default function CustomCursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const [enabled, setEnabled] = useState(false);
  const [cursorText, setCursorText] = useState("");
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!finePointer || reducedMotion) return;

    setEnabled(true);
    document.body.classList.add("fd-custom-cursor-active");

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;
    let rafId = 0;

    const onMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      }
      const target = e.target?.closest?.("a, button, input, [data-cursor]");
      if (target) {
        setHovered(true);
        setCursorText(target.getAttribute("data-cursor") || "");
      } else {
        setHovered(false);
        setCursorText("");
      }
    };

    const onDown = () => setPressed(true);
    const onUp = () => setPressed(false);

    const animate = () => {
      ringX += (mouseX - ringX) * 0.14;
      ringY += (mouseY - ringY) * 0.14;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      }
      rafId = window.requestAnimationFrame(animate);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    rafId = window.requestAnimationFrame(animate);

    return () => {
      document.body.classList.remove("fd-custom-cursor-active");
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  if (!enabled) return null;

  return (
    <>
      <style>{`
        body.fd-custom-cursor-active,
        body.fd-custom-cursor-active a,
        body.fd-custom-cursor-active button {
          cursor: none !important;
        }
      `}</style>

      {/* Precision center dot */}
      <div
        ref={dotRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[9999] -ml-1 -mt-1 h-2 w-2 rounded-full bg-white mix-blend-difference transition-opacity duration-200"
        style={{ opacity: cursorText ? 0 : 1 }}
      />

      {/* Inertial magnetic ring */}
      <div
        ref={ringRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[9998] flex items-center justify-center"
      >
        <div
          className={`-translate-x-1/2 -translate-y-1/2 rounded-full border transition-all duration-200 ease-out flex items-center justify-center ${
            cursorText
              ? "h-14 w-14 border-amber-300/60 bg-amber-300/10 backdrop-blur-md text-[9px] font-mono uppercase tracking-[0.14em] text-amber-200"
              : hovered
              ? "h-11 w-11 border-white/60 bg-white/10 backdrop-blur-[2px]"
              : "h-8 w-8 border-white/30 bg-transparent"
          } ${pressed ? "scale-75" : "scale-100"}`}
        >
          {cursorText || null}
        </div>
      </div>
    </>
  );
}
