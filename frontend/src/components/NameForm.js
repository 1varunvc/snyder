// components/NameForm.js
import { useState } from 'react';

/**
 * A field for the name of a playlist.
 */
export default function NameForm({ label, button, name = '', onSubmit }) {
  const [text, setText] = useState(name);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!text.trim()) return;
    onSubmit(text.trim());
    setText(name && text.trim());
  };

  return (
    <form className="nameForm" onSubmit={handleSubmit}>
      <input
        type="text"
        aria-label={label}
        placeholder={label}
        autoComplete="off"
        maxLength="60"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <button type="submit" className="button">
        {button}
      </button>
    </form>
  );
}
