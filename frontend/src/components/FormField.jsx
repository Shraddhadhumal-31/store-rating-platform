import { useId, useState } from 'react';
import { announceFieldError } from '../utils/validation.js';

export function FormField({
  label,
  hint,
  error,
  required = false,
  children,
  onBlurValidate,
}) {
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const [touched, setTouched] = useState(false);

  const showError = Boolean(error);
  const describedBy = [hint ? hintId : null, showError ? errorId : null]
    .filter(Boolean)
    .join(' ') || undefined;

  const handleBlur = (value) => {
    setTouched(true);
    if (onBlurValidate) {
      const errMsg = onBlurValidate(value);
      if (errMsg) {
        announceFieldError(`${label}: ${errMsg}`);
      }
    }
  };

  return (
    <div className="field">
      <label className="field-label" htmlFor={inputId}>
        {label}
        {required && (
          <span className="field-required" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {hint && (
        <span id={hintId} className="field-hint">
          {hint}
        </span>
      )}
      {children({
        id: inputId,
        'aria-describedby': describedBy,
        'aria-invalid': showError ? 'true' : 'false',
        classNameFallback: showError && touched ? 'user-invalid-fallback' : '',
        onBlurNotify: handleBlur,
      })}
      <div
        id={errorId}
        className={`field-error ${showError ? 'is-visible' : ''}`}
      >
        {showError && (
          <>
            <span role="img" aria-label="Error">
              !
            </span>
            <span>{error}</span>
          </>
        )}
      </div>
    </div>
  );
}
