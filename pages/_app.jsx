// pages/_app.jsx
import '../styles/globals.css';
import Head from 'next/head';

export default function App({ Component, pageProps }) {
  return (
    <>
      <Head>
        <title>GBC Analytics Dashboard</title>
        <meta name="description" content="Дашборд заказов Nova Collection" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <Component {...pageProps} />
    </>
  );
}