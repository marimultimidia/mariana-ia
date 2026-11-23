const names = [
  'Mariana',
  'Denise',
  'Aylton',
  'Marta',
  'Daniel',
  'Lara',
  'Chico',
];

export default function HomePage() {
  return (
    <ul
      style={{
        listStyle: 'none',
        padding: 0,
        margin: 0,
        textAlign: 'center',
        fontSize: 'clamp(1.75rem, 4vw, 2.75rem)',
        fontWeight: 700,
        lineHeight: 1.8,
        letterSpacing: '0.05em',
        textTransform: 'uppercase',
      }}
    >
      {names.map((name) => (
        <li key={name}>{name}</li>
      ))}
    </ul>
  );
}
