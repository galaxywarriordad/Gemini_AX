export type IconName =
  | 'grid'
  | 'screen'
  | 'paper'
  | 'power'
  | 'settings'
  | 'anchor'
  | 'arrow'
  | 'sun'
  | 'bell'
  | 'check'
  | 'expand'
  | 'waves'
  | 'close';

export function Icon({ name, className = 'h-5 w-5' }: { name: IconName; className?: string }) {
  const paths: Record<IconName, string> = {
    grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    screen: 'M3 4h18v13H3z M8 21h8 M12 17v4',
    paper: 'M3 5h18v14H3z M7 9h5 M7 13h10 M17 9h.01',
    power: 'M12 2v10 M6 5a9 9 0 1 0 12 0',
    settings: 'M4 6h16 M4 12h16 M4 18h16 M8 3v6 M16 9v6 M9 15v6',
    anchor: 'M12 3v17 M8 6h8 M4 13v3a8 8 0 0 0 16 0v-3 M1 16l3-3 3 3 M17 16l3-3 3 3',
    arrow: 'M5 12h14 M14 7l5 5-5 5',
    sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 1v3 M12 20v3 M1 12h3 M20 12h3 M4 4l2 2 M18 18l2 2 M4 20l2-2 M18 6l2-2',
    bell: 'M5 17h14l-2-3V9a5 5 0 0 0-10 0v5z M10 21h4',
    check: 'M5 12l4 4L19 6',
    expand: 'M9 3H3v6 M15 3h6v6 M3 15v6h6 M21 15v6h-6',
    waves: 'M2 7q3-4 6 0t6 0 6 0 M2 12q3-4 6 0t6 0 6 0 M2 17q3-4 6 0t6 0 6 0',
    close: 'M6 6l12 12 M6 18L18 6',
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} shrink-0`}
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
