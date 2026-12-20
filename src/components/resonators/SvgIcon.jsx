'use client';

export default function SvgIcon({ html, className = '' }) {
  return (
    <span
      className={className}
      style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
