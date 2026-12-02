import { useState } from 'react';

export function PasswordInput({
  id,
  name,
  value,
  onChange,
  onBlur,
  autoComplete,
  required = false,
  minLength,
  maxLength,
  pattern,
  ariaDescribedBy,
  ariaInvalid = 'false',
  placeholder,
  autoFocus = false,
}) {
  const [revealed, setRevealed] = useState(false);

  return (
    <div className="password-input-wrap">
      <input
        id={id}
        name={name}
        type={revealed ? 'text' : 'password'}
        className="field-input"
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        autoComplete={autoComplete}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
        pattern={pattern}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid}
        placeholder={placeholder}
        autoFocus={autoFocus}
      />
      <button
        type="button"
        className="password-toggle-btn"
        aria-pressed={revealed}
        aria-label={revealed ? 'Hide password' : 'Show password'}
        onClick={() => setRevealed((prev) => !prev)}
      >
        {revealed ? 'Hide' : 'Show'}
      </button>
    </div>
  );
}
