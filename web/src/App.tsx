import { useEffect, useState } from 'react';
import { Joystick, type Direction } from './components/Joystick';
import { wsClient } from './ws/wsClient';
import './index.css';

// En produccion, apuntar a la VM: wss://TU_VM_IP/ws
// En desarrollo local, el proxy de Vite redirige /ws → ws://localhost:3000/ws
const WS_URL = import.meta.env.VITE_WS_URL ?? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;

export default function App() {
  const [serverConnected, setServerConnected] = useState(false);
  const [esp32Connected, setEsp32Connected] = useState(false);
  const [lastCmd, setLastCmd] = useState<string>('--');

  useEffect(() => {
    const unsubStatus = wsClient.onStatus(setServerConnected);
    const unsubMsg = wsClient.onMessage((msg) => {
      if (msg.type === 'esp32_status') {
        setEsp32Connected(msg.connected as boolean);
      }
    });

    wsClient.connect(WS_URL);

    return () => {
      unsubStatus();
      unsubMsg();
      wsClient.disconnect();
    };
  }, []);

  const handleCommand = (dir: Direction) => {
    wsClient.send({ type: 'move', dir });
    setLastCmd(dir);
  };

  const handleStop = () => {
    wsClient.send({ type: 'stop' });
    setLastCmd('stop');
  };

  return (
    <div className="app">
      <header className="header">
        <h1 className="title">AutoRC</h1>
        <p className="subtitle">Control remoto del vehiculo</p>
      </header>

      <div className="status-bar">
        <StatusDot label="Servidor" active={serverConnected} />
        <StatusDot label="ESP32" active={esp32Connected} />
      </div>

      {!serverConnected && (
        <div className="banner banner-warn">
          Conectando al servidor...
        </div>
      )}
      {serverConnected && !esp32Connected && (
        <div className="banner banner-warn">
          ESP32 no conectado. Esperando vehiculo...
        </div>
      )}
      {serverConnected && esp32Connected && (
        <div className="banner banner-ok">
          Listo. Usa el joystick o el teclado para controlar.
        </div>
      )}

      <main className="main">
        <Joystick
          onCommand={handleCommand}
          onStop={handleStop}
          disabled={!esp32Connected}
        />
      </main>

      <footer className="footer">
        Ultimo comando: <span className="cmd-label">{lastCmd}</span>
      </footer>
    </div>
  );
}

function StatusDot({ label, active }: { label: string; active: boolean }) {
  return (
    <div className="status-dot-wrapper">
      <span className={`status-dot ${active ? 'dot-ok' : 'dot-off'}`} />
      <span className="status-label">{label}</span>
    </div>
  );
}
