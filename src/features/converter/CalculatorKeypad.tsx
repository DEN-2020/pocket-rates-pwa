import { useI18n } from '../../shared/i18n';
import { ChevronDownIcon, ChevronUpIcon } from '../../shared/ui/icons';

interface CalculatorKeypadProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onToken: (token: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  onToggleSign: () => void;
  onEquals: () => void;
}

export function CalculatorKeypad({
  collapsed,
  onToggleCollapsed,
  onToken,
  onBackspace,
  onClear,
  onToggleSign,
  onEquals
}: CalculatorKeypadProps) {
  const { t } = useI18n();

  return (
    <section className={`calculator-shell ${collapsed ? 'is-collapsed' : ''}`} aria-label={t.converter.calc.aria}>
      <div className="calculator-toolbar">
        <button
          className="calculator-collapse"
          type="button"
          onClick={onToggleCollapsed}
          aria-label={collapsed ? t.converter.calc.openAria : t.converter.calc.collapseAria}
          aria-expanded={!collapsed}
        >
          {collapsed ? <ChevronUpIcon /> : <ChevronDownIcon />}
          <span>{collapsed ? t.converter.calc.calculatorLabel : t.converter.calc.hideLabel}</span>
        </button>

        {!collapsed && (
          <div className="calculator-extra" aria-label={t.converter.calc.extraAria}>
            <button type="button" onClick={() => onToken('(')} aria-label={t.converter.calc.openParenAria}>(</button>
            <button type="button" onClick={() => onToken(')')} aria-label={t.converter.calc.closeParenAria}>)</button>
          </div>
        )}
      </div>

      {!collapsed && (
        <div className="calculator">
          <button className="calc-key is-muted" type="button" onClick={onClear}>C</button>
          <button className="calc-key is-muted" type="button" aria-label={t.converter.calc.backspaceAria} onClick={onBackspace}>⌫</button>
          <button className="calc-key is-muted" type="button" onClick={() => onToken('%')}>%</button>
          <button className="calc-key is-operator" type="button" onClick={() => onToken('÷')}>÷</button>

          {['7', '8', '9'].map((n) => (
            <button key={n} className="calc-key" type="button" onClick={() => onToken(n)}>{n}</button>
          ))}
          <button className="calc-key is-operator" type="button" onClick={() => onToken('×')}>×</button>

          {['4', '5', '6'].map((n) => (
            <button key={n} className="calc-key" type="button" onClick={() => onToken(n)}>{n}</button>
          ))}
          <button className="calc-key is-operator" type="button" onClick={() => onToken('−')}>−</button>

          {['1', '2', '3'].map((n) => (
            <button key={n} className="calc-key" type="button" onClick={() => onToken(n)}>{n}</button>
          ))}
          <button className="calc-key is-operator" type="button" onClick={() => onToken('+')}>+</button>

          <button className="calc-key is-muted" type="button" aria-label={t.converter.calc.toggleSignAria} onClick={onToggleSign}>±</button>
          <button className="calc-key" type="button" onClick={() => onToken('0')}>0</button>
          <button className="calc-key" type="button" onClick={() => onToken('.')}>.</button>
          <button className="calc-key is-equals" type="button" onClick={onEquals}>=</button>
        </div>
      )}
    </section>
  );
}
