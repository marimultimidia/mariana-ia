import './globals.css';

export const metadata = {
  title: 'Marimultimidia — Em construção',
  description:
    'Estamos neste exato momento construindo o Marimultimidia. Um lugar na internet para quem trabalha ou se interessa sobre tecnologia e precisa consumir conteúdos com valor concreto.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
