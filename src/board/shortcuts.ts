// Board keyboard shortcuts, handled in BoardPage.tsx. No React here.

/** Shown by the board's Shortcuts panel. */
export const SHORTCUTS: [key: string, action: string][] = [
  ['Space', 'Play or pause (Time mode)'],
  ['.', 'Step once while paused'],
  ['0', 'Reset the clock to t = 0'],
  ['R', 'Rotate the selected part'],
  ['Delete', 'Delete the selected part'],
  ['Esc', 'Close this list, cancel placing, back to Select, or clear the selection'],
  ['?', 'Show or hide this list'],
];
