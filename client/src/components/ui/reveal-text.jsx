import './reveal-text.css';

export function RevealText({ text, className = '', delay = 0.25, letterDelay = 0.075 }) {
  return (
    <span
      className={`reveal-text ${className}`}
      role="text"
      aria-label={text}
      style={{ '--reveal-delay': `${delay}s`, '--reveal-letter-delay': `${letterDelay}s` }}
    >
      {Array.from(text).map((character, index) => (
        <span className="reveal-text-letter" aria-hidden="true" style={{ '--letter-index': index }} key={`${character}-${index}`}>
          {character === ' ' ? '\u00a0' : character}
        </span>
      ))}
    </span>
  );
}

export default RevealText;
