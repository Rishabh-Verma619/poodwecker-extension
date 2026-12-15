import { useRef, useState, type PointerEvent, type ReactNode } from 'react';

const STORAGE_KEY = 'boardSize';
const MIN_SIZE = 240;

export default function ResizableBoard({ children }: { children: ReactNode }) {
  const boardRef = useRef<HTMLDivElement>(null);
  // Remembered, because each puzzle mounts a new board. The CSS keeps it from outgrowing the window.
  const [size, setSize] = useState(Number(localStorage.getItem(STORAGE_KEY)) || null);

  function handleMove(event: PointerEvent<HTMLDivElement>) {
    if (!boardRef.current || !event.currentTarget.hasPointerCapture(event.pointerId)) {
      return;
    }
    const { left, top } = boardRef.current.getBoundingClientRect();
    const newSize = Math.max(MIN_SIZE, Math.round(Math.max(event.clientX - left, event.clientY - top)));
    setSize(newSize);
    localStorage.setItem(STORAGE_KEY, String(newSize));
  }

  return (
    <div ref={boardRef} className="board" style={size ? { maxWidth: size } : undefined}>
      {children}
      <div
        className="resize-handle"
        title="Drag to resize"
        onPointerDown={event => event.currentTarget.setPointerCapture(event.pointerId)}
        onPointerMove={handleMove}
      >
        <svg viewBox="0 0 16 16" width="16" height="16" stroke="currentColor" strokeWidth="2">
          <path d="M15 3 3 15M15 9l-6 6" />
        </svg>
      </div>
    </div>
  );
}
