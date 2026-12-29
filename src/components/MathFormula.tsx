import { useMemo } from 'react';
import katex from 'katex';

interface MathFormulaProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

export function MathFormula({ latex, displayMode = false, className = '' }: MathFormulaProps) {
  const rendered = useMemo(() => {
    const clean = (latex || '').trim().replace(/^\$\$|\$\$$/g, '').replace(/^\$|\$$/g, '');
    if (!clean) return { html: '', error: false };
    try {
      const html = katex.renderToString(clean, {
        displayMode,
        throwOnError: false,
        strict: false,
        trust: false,
      });
      return { html, error: false };
    } catch {
      return { html: '', error: true };
    }
  }, [latex, displayMode]);

  if (rendered.error || !rendered.html) {
    return <code className={`font-mono-tabular text-sm ${className}`}>{latex}</code>;
  }

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: rendered.html }}
    />
  );
}
