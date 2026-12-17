export function prepareTrial(
  host: HTMLElement,
  onEdit: (() => void) | null,
  track: (action: string) => void,
): { open(email: string): void; destroy(): void }
