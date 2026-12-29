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

export type ScriptLanguage = 'javascript' | 'python' | 'java' | 'react';

export interface CustomScriptExecutionContext {
  element: DesignElement;
  frame: DesignFrame;
  inputs: Record<string, string>;
  toast: (message: string, tone?: 'info' | 'success' | 'error') => void;
  navigate: (frameNameOrId: string) => void;
  goBack: () => void;
}

function evalSafeExpr(expr: string, scope: Record<string, unknown>): unknown {
  const clean = expr.trim();
  if (!clean) return '';
  if (
    (clean.startsWith('"') && clean.endsWith('"')) ||
    (clean.startsWith("'") && clean.endsWith("'"))
  ) {
    return clean.slice(1, -1);
  }
  if (clean.startsWith('f"') && clean.endsWith('"')) {
    return clean.slice(2, -1).replace(/\{([^}]+)\}/g, (_, k) => {
      const val = evalSafeExpr(k, scope);
      return String(val ?? '');
    });
  }
  if (clean.startsWith("f'") && clean.endsWith("'")) {
    return clean.slice(2, -1).replace(/\{([^}]+)\}/g, (_, k) => {
      const val = evalSafeExpr(k, scope);
      return String(val ?? '');
    });
  }
  try {
    const keys = Object.keys(scope);
    const vals = Object.values(scope);
    const fn = new Function(...keys, `return (${clean});`);
    return fn(...vals);
  } catch {
    return clean;
  }
}

function executePythonSnippet(script: string, ctx: CustomScriptExecutionContext): string[] {
  const outputs: string[] = [];
  const scope: Record<string, unknown> = {
    element_name: ctx.element.name,
    element_text: ctx.element.props.text || ctx.element.name,
    inputs: ctx.inputs,
    True: true,
    False: false,
    None: null,
  };

  const lines = script.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const rawLine = lines[i].trim();
    if (!rawLine || rawLine.startsWith('#') || rawLine.startsWith('import ') || rawLine.startsWith('from ')) {
      continue;
    }

    const printMatch = rawLine.match(/^print\s*\((.*)\)\s*$/);
    if (printMatch) {
      const val = evalSafeExpr(printMatch[1], scope);
      const msg = String(val ?? '');
      outputs.push(msg);
      ctx.toast(`[Python] ${msg}`, 'success');
      continue;
    }

    const toastMatch = rawLine.match(/^(?:toast|alert)\s*\((.*)\)\s*$/);
    if (toastMatch) {
      const val = evalSafeExpr(toastMatch[1], scope);
      const msg = String(val ?? '');
      outputs.push(msg);
      ctx.toast(`[Python] ${msg}`, 'info');
      continue;
    }

    const navMatch = rawLine.match(/^navigate\s*\((.*)\)\s*$/);
    if (navMatch) {
      const target = String(evalSafeExpr(navMatch[1], scope) ?? '');
      ctx.navigate(target);
      outputs.push(`Navigated -> ${target}`);
      continue;
    }

    const assignMatch = rawLine.match(/^([a-zA-Z_]\w*)\s*=\s*(.+)$/);
    if (assignMatch && !rawLine.includes('==')) {
      scope[assignMatch[1]] = evalSafeExpr(assignMatch[2], scope);
    }
  }

  if (outputs.length === 0) {
    const msg = `[Python] Executed script on "${ctx.element.name}"`;
    outputs.push(msg);
    ctx.toast(msg, 'success');
  }
  return outputs;
}

function executeJavaSnippet(script: string, ctx: CustomScriptExecutionContext): string[] {
  const outputs: string[] = [];
  const scope: Record<string, unknown> = {
    elementName: ctx.element.name,
    elementText: ctx.element.props.text || ctx.element.name,
    inputs: ctx.inputs,
  };

  const lines = script.split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim().replace(/;+$/, '');
    if (
      !line ||
      line.startsWith('//') ||
      line.startsWith('import ') ||
      line.startsWith('public class') ||
      line.startsWith('public static void main') ||
      line === '{' ||
      line === '}'
    ) {
      continue;
    }

    const sysOutMatch = line.match(/^System\.out\.print(?:ln)?\s*\((.*)\)\s*$/);
    if (sysOutMatch) {
      const val = evalSafeExpr(sysOutMatch[1], scope);
      const msg = String(val ?? '');
      outputs.push(msg);
      ctx.toast(`[Java] ${msg}`, 'success');
      continue;
    }

    const toastMatch = line.match(/^(?:toast|alert|JOptionPane\.showMessageDialog)\s*\((.*)\)\s*$/);
    if (toastMatch) {
      const arg = toastMatch[1].replace(/^null\s*,\s*/, '');
      const val = evalSafeExpr(arg, scope);
      const msg = String(val ?? '');
      outputs.push(msg);
      ctx.toast(`[Java] ${msg}`, 'info');
      continue;
    }

    const navMatch = line.match(/^navigate\s*\((.*)\)\s*$/);
    if (navMatch) {
      const target = String(evalSafeExpr(navMatch[1], scope) ?? '');
      ctx.navigate(target);
      outputs.push(`Navigated -> ${target}`);
      continue;
    }

    const declMatch = line.match(/^(?:String|int|double|float|boolean|var)\s+([a-zA-Z_]\w*)\s*=\s*(.+)$/);
    if (declMatch) {
      scope[declMatch[1]] = evalSafeExpr(declMatch[2], scope);
      continue;
    }

    const assignMatch = line.match(/^([a-zA-Z_]\w*)\s*=\s*(.+)$/);
    if (assignMatch && !line.includes('==')) {
      scope[assignMatch[1]] = evalSafeExpr(assignMatch[2], scope);
    }
  }

  if (outputs.length === 0) {
    const msg = `[Java] Executed script on "${ctx.element.name}"`;
    outputs.push(msg);
    ctx.toast(msg, 'success');
  }
  return outputs;
}

function executeReactSnippet(script: string, ctx: CustomScriptExecutionContext): void {
  // Support direct JS handler logic plus React component/alert/toast extraction
  const stripped = script
    .replace(/import\s+[^;]+;?/g, '')
    .replace(/export\s+default\s+/g, '')
    .trim();

  const jsxTextMatch = stripped.match(/return\s*\(\s*<[^>]+>([\s\S]*?)<\/[^>]+>\s*\)/);
  if (jsxTextMatch && !/(toast|alert|navigate|console\.log)\s*\(/.test(stripped)) {
    const text = jsxTextMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    ctx.toast(`[React] ${text || `Rendered on ${ctx.element.name}`}`, 'success');
    return;
  }

  const fnBodyMatch = stripped.match(/function\s+\w+\s*\([^)]*\)\s*\{([\s\S]*)\}\s*$/);
  const codeToRun = fnBodyMatch ? fnBodyMatch[1] : stripped;
  const safeAlert = (msg: unknown) => ctx.toast(`[React] ${String(msg ?? '')}`, 'info');
  const safeConsole = {
    log: (...args: unknown[]) => ctx.toast(`[React] ${args.map(String).join(' ')}`, 'success'),
  };
  const fn = new Function(
    'ctx',
    'inputs',
    'toast',
    'navigate',
    'goBack',
    'alert',
    'console',
    codeToRun
  );
  fn(ctx, ctx.inputs, ctx.toast, ctx.navigate, ctx.goBack, safeAlert, safeConsole);
}

export function executeElementCustomScript(
  script: string,
  ctx: CustomScriptExecutionContext,
  language?: ScriptLanguage
): { ok: boolean; error?: string; output?: string } {
  const trimmed = (script || '').trim();
  if (!trimmed) return { ok: true };

  const lang: ScriptLanguage =
    language || ctx.element.props.customScriptLanguage || 'javascript';

  try {
    if (lang === 'python') {
      const outputs = executePythonSnippet(trimmed, ctx);
      return { ok: true, output: outputs.join('\n') };
    }
    if (lang === 'java') {
      const outputs = executeJavaSnippet(trimmed, ctx);
      return { ok: true, output: outputs.join('\n') };
    }
    if (lang === 'react') {
      executeReactSnippet(trimmed, ctx);
      return { ok: true, output: 'React handler executed' };
    }

    const safeAlert = (msg: unknown) => {
      ctx.toast(String(msg ?? ''), 'info');
    };
    const safeConsole = {
      log: (...args: unknown[]) => ctx.toast(args.map(String).join(' '), 'info'),
    };
    const fn = new Function(
      'ctx',
      'inputs',
      'toast',
      'navigate',
      'goBack',
      'alert',
      'console',
      trimmed
    );
    fn(ctx, ctx.inputs, ctx.toast, ctx.navigate, ctx.goBack, safeAlert, safeConsole);
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    ctx.toast(`Script error (${lang}): ${message}`, 'error');
    return { ok: false, error: message };
  }
}
