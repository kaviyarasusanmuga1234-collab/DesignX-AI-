import { DesignElement, DesignFrame, InputValidationRule } from '../types/design';

export interface ValidationResult {
  valid: boolean;
  reason?: string;
}

export function validateInputValue(
  rawValue: string,
  rule?: InputValidationRule,
  options?: { requireNonEmptyOnSubmit?: boolean }
): ValidationResult {
  const value = rawValue ?? '';
  if (!rule) return { valid: true };

  if (options?.requireNonEmptyOnSubmit && rule.mode !== 'any' && value.trim().length === 0) {
    return {
      valid: false,
      reason: rule.errorMessage || 'This field is required',
    };
  }

  if (value.length === 0) {
    if (options?.requireNonEmptyOnSubmit && rule.minLength && rule.minLength > 0) {
      return {
        valid: false,
        reason: rule.errorMessage || `Minimum ${rule.minLength} characters required`,
      };
    }
    return { valid: true };
  }

  if (rule.minLength && rule.minLength > 0 && value.trim().length < rule.minLength) {
    return {
      valid: false,
      reason: rule.errorMessage || `Minimum ${rule.minLength} characters required`,
    };
  }

  switch (rule.mode) {
    case 'numbers': {
      if (!/^\d+$/.test(value.trim())) {
        return {
          valid: false,
          reason: rule.errorMessage || 'Numbers only (0-9) are allowed',
        };
      }
      return { valid: true };
    }
    case 'text': {
      // Allows English letters, Tamil Unicode block (\u0B80-\u0BFF), and spaces
      if (!/^[a-zA-Z\s\u0B80-\u0BFF]+$/.test(value)) {
        return {
          valid: false,
          reason: rule.errorMessage || 'Letters only are allowed (no digits or symbols)',
        };
      }
      return { valid: true };
    }
    case 'alphanumeric': {
      if (!/^[a-zA-Z0-9\s\u0B80-\u0BFF]+$/.test(value)) {
        return {
          valid: false,
          reason: rule.errorMessage || 'Only letters and numbers are allowed',
        };
      }
      return { valid: true };
    }
    case 'email-at': {
      if (!value.includes('@') || value.startsWith('@') || value.endsWith('@')) {
        return {
          valid: false,
          reason: rule.errorMessage || 'Must include a valid @ symbol',
        };
      }
      return { valid: true };
    }
    case 'custom': {
      if (rule.requiredChars && rule.requiredChars.trim().length > 0) {
        const tokens = rule.requiredChars
          .split(/[,\s]+/)
          .map((t) => t.trim())
          .filter(Boolean);
        const charsToCheck =
          tokens.length === 1 && tokens[0].length > 1 ? tokens[0].split('') : tokens;
        const missing = charsToCheck.filter((ch) => !value.includes(ch));
        if (missing.length > 0) {
          return {
            valid: false,
            reason:
              rule.errorMessage || `Must include symbol(s): ${missing.join(' ')}`,
          };
        }
      }
      if (rule.customRegex && rule.customRegex.trim().length > 0) {
        try {
          const re = new RegExp(rule.customRegex);
          if (!re.test(value)) {
            return {
              valid: false,
              reason: rule.errorMessage || 'Value does not match custom pattern',
            };
          }
        } catch {
          return {
            valid: false,
            reason: 'Invalid custom regex pattern',
          };
        }
      }
      return { valid: true };
    }
    case 'any':
    default:
      return { valid: true };
  }
}

export interface CustomScriptExecutionContext {
  element: DesignElement;
  frame: DesignFrame;
  inputs: Record<string, string>;
  toast: (message: string, tone?: 'info' | 'success' | 'error') => void;
  navigate: (frameNameOrId: string) => void;
  goBack: () => void;
}

export function executeElementCustomScript(
  script: string,
  ctx: CustomScriptExecutionContext
): { ok: boolean; error?: string } {
  const trimmed = (script || '').trim();
  if (!trimmed) return { ok: true };

  try {
    const safeAlert = (msg: unknown) => {
      ctx.toast(String(msg ?? ''), 'info');
    };
    const fn = new Function(
      'ctx',
      'inputs',
      'toast',
      'navigate',
      'goBack',
      'alert',
      trimmed
    );
    fn(ctx, ctx.inputs, ctx.toast, ctx.navigate, ctx.goBack, safeAlert);
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    ctx.toast(`Script error: ${message}`, 'error');
    return { ok: false, error: message };
  }
}
