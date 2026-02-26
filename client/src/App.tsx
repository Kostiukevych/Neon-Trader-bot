import React, { useEffect } from 'react';
import './style.css';

const isPaid = true;

function App() {
  useEffect(() => {
    if (isPaid) {
      // Load the script dynamically
      const script = document.createElement('script');
      script.src = '/src/script.js';
      script.type = 'module';
      script.async = true;
      document.body.appendChild(script);

      return () => {
        document.body.removeChild(script);
      };
    }
  }, []);

  if (!isPaid) {
    return (
      <div style={{
        backgroundColor: '#000',
        color: '#ff003c',
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'Orbitron, sans-serif',
        fontSize: '2rem',
        textAlign: 'center',
        border: '5px solid #ff003c',
        textShadow: '0 0 10px #ff003c'
      }}>
        ДОСТУП ОГРАНИЧЕН. ТРЕБУЕТСЯ ПОДПИСКА
      </div>
    );
  }

  // Return the container your script expects. 
  // Based on your previous index.html, it used .main-container and other elements.
  // We provide a fragment so the script can find/inject into the body or its own markers.
  return null;
}

export default App;