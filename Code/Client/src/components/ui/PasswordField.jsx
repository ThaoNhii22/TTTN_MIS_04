import { useState } from 'react';

function PasswordField({ id, label, visibilityLabel = label, hint, ...inputProps }) {
  const [visible, setVisible] = useState(false);
  const hintId = hint ? `${id}-hint` : undefined;

  return (
    <div className="form-group">
      <label htmlFor={id}>{label}</label>
      <div className="password-field">
        <input {...inputProps} id={id} type={visible ? 'text' : 'password'} aria-describedby={hintId}
          spellCheck={false} autoCapitalize="none" />
        <button
          type="button"
          className="password-field__toggle"
          aria-controls={id}
          aria-label={`${visible ? 'Ẩn' : 'Hiện'} ${visibilityLabel.toLocaleLowerCase('vi')}`}
          onClick={() => setVisible((previous) => !previous)}
        >
          {visible ? 'Ẩn' : 'Hiện'}
        </button>
      </div>
      {hint && <small id={hintId}>{hint}</small>}
    </div>
  );
}

export default PasswordField;
