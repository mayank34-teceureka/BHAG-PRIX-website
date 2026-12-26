import React, { useId } from 'react';

export interface ClaimInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id' | 'onChange'> {
  label: string;
  id?: string;
  error?: string;
  hint?: string;
  /** Value change handler receiving the string value directly */
  onChange?: (value: string) => void;
  /** Optional native input change event handler */
  onChangeEvent?: React.ChangeEventHandler<HTMLInputElement>;
  containerClassName?: string;
  containerStyle?: React.CSSProperties;
}

const STYLE_ID = 'bhag-claim-input-styles';

const COMPONENT_CSS = `
.bhag-claim-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}

.bhag-claim-field__label-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.bhag-claim-field__label {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.2;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #C4BEB8;
}

.bhag-claim-field__req {
  color: #E4573D;
  margin-left: 4px;
}

.bhag-claim-field__hint {
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #C4BEB8;
  opacity: 0.72;
}

.bhag-claim-field__input {
  width: 100%;
  min-height: 48px;
  padding: 12px 0;
  background: #050505;
  border: 0;
  border-bottom: 1px solid #E4573D;
  border-radius: 0;
  color: #E8E4E2;
  font-family: var(--font-body);
  font-size: 16px;
  line-height: 1.3;
  outline: none;
  appearance: none;
  -webkit-appearance: none;
  transition: border-bottom-color 140ms cubic-bezier(0.22, 1, 0.36, 1);
}

.bhag-claim-field__input::placeholder {
  color: #5C5855;
}

.bhag-claim-field__input:hover:not(:disabled) {
  border-bottom-color: #E8E4E2;
}

.bhag-claim-field__input:focus {
  border-bottom: 2px solid #E8E4E2;
  padding-bottom: 11px;
  outline: none;
}

.bhag-claim-field__input[aria-invalid='true'] {
  border-bottom-color: #E4573D;
  border-bottom-width: 2px;
  padding-bottom: 11px;
}

.bhag-claim-field__input:disabled {
  border-bottom-color: #2A2625;
  color: #C4BEB8;
  cursor: not-allowed;
}

/* Suppress bright browser autofill background */
.bhag-claim-field__input:-webkit-autofill,
.bhag-claim-field__input:-webkit-autofill:hover,
.bhag-claim-field__input:-webkit-autofill:focus {
  -webkit-text-fill-color: #E8E4E2;
  -webkit-box-shadow: 0 0 0 1000px #050505 inset !important;
  caret-color: #E4573D;
}

.bhag-claim-field__error {
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 1.3;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #E4573D;
}
`;

function injectStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const el = document.createElement('style');
  el.id = STYLE_ID;
  el.textContent = COMPONENT_CSS;
  document.head.appendChild(el);
}

export const ClaimInput = React.forwardRef<HTMLInputElement, ClaimInputProps>(
  (
    {
      label,
      id: providedId,
      error,
      hint,
      required,
      onChange,
      onChangeEvent,
      className = '',
      containerClassName = '',
      containerStyle,
      ...inputProps
    },
    ref
  ) => {
    injectStyles();

    const generatedId = useId();
    const inputId = providedId ?? `claim-input-${generatedId}`;
    const errorId = error ? `${inputId}-error` : undefined;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange?.(e.target.value);
      onChangeEvent?.(e);
    };

    return (
      <div
        className={`bhag-claim-field ${containerClassName}`.trim()}
        style={containerStyle}
      >
        <div className="bhag-claim-field__label-row">
          <label htmlFor={inputId} className="bhag-claim-field__label">
            {label}
            {required && (
              <span className="bhag-claim-field__req" aria-hidden="true">
                *
              </span>
            )}
          </label>
          {hint && <span className="bhag-claim-field__hint">{hint}</span>}
        </div>
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          onChange={handleChange}
          className={`bhag-claim-field__input ${className}`.trim()}
          {...inputProps}
        />
        {error && (
          <p id={errorId} role="alert" className="bhag-claim-field__error">
            {error}
          </p>
        )}
      </div>
    );
  }
);

ClaimInput.displayName = 'ClaimInput';

export default ClaimInput;
