import { useState } from 'react'

export function FormField({ label, name, error, hint, type = 'text', ...props }) {
  const [visible, setVisible] = useState(false)
  const password = type === 'password'
  const helpId = error || hint ? `${name}-help` : undefined
  return (
    <div className="form-field">
      <label htmlFor={name}>{label}</label>
      <div className={password ? 'password-input' : undefined}>
        <input {...props} id={name} name={name} type={password && visible ? 'text' : type}
          aria-invalid={error ? true : undefined} aria-describedby={helpId} />
        {password && <button className="password-toggle" type="button" aria-label={`${visible ? 'Masquer' : 'Afficher'} ${label.toLowerCase()}`}
          onClick={() => setVisible(!visible)}>{visible ? 'Masquer' : 'Afficher'}</button>}
      </div>
      {(error || hint) && <p id={helpId} className={error ? 'field-error' : 'field-hint'}>{error || hint}</p>}
    </div>
  )
}
