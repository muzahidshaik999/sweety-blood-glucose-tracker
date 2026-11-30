export default function BrandLogo({ variant = 'dark', markOnly = false, className = '' }) {
  const src = markOnly
    ? `/sweety-mark${variant === 'light' ? '-light' : ''}.svg`
    : `/sweety-logo${variant === 'light' ? '-light' : ''}.svg`;

  return (
    <img
      className={className}
      src={src}
      alt={markOnly ? 'Sweety' : 'Sweety Blood Glucose Tracker'}
      draggable="false"
    />
  );
}
