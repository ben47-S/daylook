"use client";

import {
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

const INITIAL_HEIGHT = 78;
const MAX_HEIGHT = 97;

export function ResizableBottomSheet({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const [height, setHeight] = useState(INITIAL_HEIGHT);
  const [dragging, setDragging] = useState(false);

  function resizeFromPointer(event: PointerEvent<HTMLButtonElement>) {
    if (!dragging) return;
    const nextHeight =
      ((window.innerHeight - event.clientY) / window.innerHeight) * 100;
    setHeight(Math.max(INITIAL_HEIGHT, Math.min(MAX_HEIGHT, nextHeight)));
  }

  function startResize(event: PointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }

  function stopResize(event: PointerEvent<HTMLButtonElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDragging(false);
  }

  function resizeWithKeyboard(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const delta = event.key === "ArrowUp" ? 2 : -2;
    setHeight((previous) =>
      Math.max(INITIAL_HEIGHT, Math.min(MAX_HEIGHT, previous + delta)),
    );
  }

  return (
    <div
      onClick={(event) => event.stopPropagation()}
      className={`flex flex-col rounded-t-2xl bg-white ${className}`}
      style={{ height: `${height}dvh`, maxHeight: `${MAX_HEIGHT}dvh` }}
    >
      <button
        type="button"
        aria-label="Redimensionner le panneau"
        title="Glisser pour agrandir ou réduire"
        onPointerDown={startResize}
        onPointerMove={resizeFromPointer}
        onPointerUp={stopResize}
        onPointerCancel={stopResize}
        onKeyDown={resizeWithKeyboard}
        className="flex h-6 w-full shrink-0 touch-none items-start justify-center pt-2 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-400"
      >
        <span
          aria-hidden="true"
          className={`h-1 w-10 rounded-full transition ${
            dragging ? "bg-zinc-500" : "bg-zinc-300"
          }`}
        />
      </button>
      {children}
    </div>
  );
}
