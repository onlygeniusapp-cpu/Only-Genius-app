export default function HomePage() {
  return <main style={{ minHeight: '100svh', display: 'grid', placeItems: 'center', padding: 24, background: 'radial-gradient(ellipse at 50% 0%, #282116 0%, #101010 52%)' }}>
    <section style={{ maxWidth: 760, textAlign: 'center' }}>
      <p style={{ letterSpacing: '.28em', color: '#c9ad75', fontSize: 11, fontWeight: 700 }}>ONLY GENIUS · KNOWLEDGE ECOSYSTEM</p>
      <h1 style={{ fontSize: 'clamp(2.8rem, 9vw, 5.8rem)', lineHeight: 1, letterSpacing: '-.06em', margin: '22px 0' }}>El conocimiento <span style={{ color: '#d8bd89', fontFamily: 'Georgia, serif', fontStyle: 'italic', fontWeight: 400 }}>evoluciona.</span></h1>
      <p style={{ color: '#aaa69e', lineHeight: 1.8, maxWidth: 560, margin: '0 auto 28px' }}>Un ecosistema para pensar mejor, aprender con intención, investigar con rigor y poner las ideas a prueba.</p>
      <a href="/only-genius-demo.html" style={{ display: 'inline-flex', alignItems: 'center', gap: 16, padding: '14px 20px', borderRadius: 9, background: 'linear-gradient(135deg,#d9bd88,#b18d52)', color: '#17130c', textDecoration: 'none', fontSize: 13, fontWeight: 700 }}>Probar ONLY GENIUS <span style={{ fontSize: 18 }}>→</span></a>
      <p style={{ color: '#77736b', fontSize: 10, letterSpacing: '.12em', marginTop: 26 }}>DEMO INTERACTIVA · MODO LOCAL · SIN CUENTA NI CLAVES</p>
    </section>
  </main>;
}
