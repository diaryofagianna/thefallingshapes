import type { GameMode } from '../game/types';

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'manual';

export interface ShareScoreSummaryInput {
  mode: GameMode;
  score: number;
  lines: number;
  maxCombo: number;
}

export interface ShareDependencies {
  navigatorObj?: {
    share?: (data: { title?: string; text?: string }) => Promise<void>;
    canShare?: (data: { title?: string; text?: string }) => boolean;
    clipboard?: {
      writeText?: (text: string) => Promise<void>;
    };
  };
  copyViaExecCommand?: (text: string) => boolean;
}

export function buildShareScoreText({
  mode,
  score,
  lines,
  maxCombo,
}: ShareScoreSummaryInput): string {
  return [
    'la chute des formes ✿ the little gianna',
    `mode: ${mode} · points: ${score.toLocaleString()} · lines: ${lines}`,
    maxCombo >= 2 ? `best combo: ${maxCombo}×` : null,
    '"pour les moments qui restent."',
  ]
    .filter(Boolean)
    .join('\n');
}

function defaultExecCommandCopy(text: string): boolean {
  if (typeof document === 'undefined' || !document.body) {
    return false;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  textarea.style.left = '-9999px';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);

  let copied = false;
  try {
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    copied = typeof document.execCommand === 'function' && document.execCommand('copy');
  } catch {
    copied = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return copied;
}

export async function shareScoreText(
  text: string,
  deps: ShareDependencies = {}
): Promise<ShareOutcome> {
  const nav =
    deps.navigatorObj ??
    (typeof navigator !== 'undefined' ? navigator : undefined);

  if (nav && typeof nav.share === 'function') {
    const payload = {
      title: 'la chute des formes ✿ the little gianna',
      text,
    };
    const canShare =
      typeof nav.canShare === 'function' ? nav.canShare(payload) : true;

    if (canShare) {
      try {
        await nav.share(payload);
        return 'shared';
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return 'cancelled';
        }
        // Otherwise fall through to clipboard fallbacks
      }
    }
  }

  if (nav?.clipboard && typeof nav.clipboard.writeText === 'function') {
    try {
      await nav.clipboard.writeText(text);
      return 'copied';
    } catch {
      // Fall through to execCommand fallback
    }
  }

  const execCopy = deps.copyViaExecCommand ?? defaultExecCommandCopy;
  if (execCopy(text)) {
    return 'copied';
  }

  return 'manual';
}
