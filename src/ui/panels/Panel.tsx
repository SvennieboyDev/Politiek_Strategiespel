import type { ReactNode } from 'react';

export function Panel(props: {
  title: string;
  side?: 'left' | 'right';
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <section className={`panel ${props.side ?? 'left'}`}>
      <header>
        <h2>{props.title}</h2>
        <button className="link" onClick={props.onClose} aria-label="Sluiten">
          ✕
        </button>
      </header>
      {props.children}
    </section>
  );
}
