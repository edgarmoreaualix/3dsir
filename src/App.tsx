import { Suspense, useEffect, useState } from 'react';
import Stage from './components/Stage';
import Hud from './components/Hud';

export default function App() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 900);
    return () => clearTimeout(t);
  }, []);

  return (
    <>
      <Suspense fallback={null}>
        <Stage />
      </Suspense>
      <div className="backdrop" />
      <Hud />
      <div className={`veil ${ready ? 'gone' : ''}`}>
        <div className="pulse">Helvetica Capital</div>
      </div>
    </>
  );
}
