import { useEffect, useState, useCallback } from 'react';
import styles from './Joystick.module.css';

export type Direction = 'forward' | 'back' | 'left' | 'right';

interface JoystickProps {
  onCommand: (dir: Direction) => void;
  onStop: () => void;
  disabled?: boolean;
}

const KEY_MAP: Record<string, Direction> = {
  ArrowUp: 'forward',
  ArrowDown: 'back',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyW: 'forward',
  KeyS: 'back',
  KeyA: 'left',
  KeyD: 'right',
};

export function Joystick({ onCommand, onStop, disabled = false }: JoystickProps) {
  const [active, setActive] = useState<Direction | null>(null);

  const handlePress = useCallback((dir: Direction) => {
    if (disabled) return;
    setActive(dir);
    onCommand(dir);
  }, [disabled, onCommand]);

  const handleRelease = useCallback(() => {
    setActive(null);
    onStop();
  }, [onStop]);

  // Soporte teclado
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (disabled) return;
      const dir = KEY_MAP[e.code];
      if (dir && active !== dir) {
        e.preventDefault();
        handlePress(dir);
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleRelease();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const dir = KEY_MAP[e.code];
      if (dir) handleRelease();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [active, disabled, handlePress, handleRelease]);

  const btnProps = (dir: Direction) => ({
    className: `${styles.btn} ${active === dir ? styles.btnActive : ''} ${disabled ? styles.btnDisabled : ''}`,
    onPointerDown: (e: React.PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); handlePress(dir); },
    onPointerUp: handleRelease,
    onPointerLeave: handleRelease,
  });

  return (
    <div className={styles.wrapper}>
      <div className={styles.dpad}>
        {/* Arriba */}
        <button {...btnProps('forward')} style={{ gridArea: 'up' }} aria-label="Adelante">
          <Arrow dir="up" />
        </button>

        {/* Izquierda */}
        <button {...btnProps('left')} style={{ gridArea: 'left' }} aria-label="Izquierda">
          <Arrow dir="left" />
        </button>

        {/* Centro - Stop */}
        <button
          className={`${styles.btn} ${styles.btnStop} ${disabled ? styles.btnDisabled : ''}`}
          style={{ gridArea: 'center' }}
          onPointerDown={handleRelease}
          aria-label="Stop"
        >
          <span className={styles.stopIcon}>■</span>
        </button>

        {/* Derecha */}
        <button {...btnProps('right')} style={{ gridArea: 'right' }} aria-label="Derecha">
          <Arrow dir="right" />
        </button>

        {/* Abajo */}
        <button {...btnProps('back')} style={{ gridArea: 'down' }} aria-label="Atras">
          <Arrow dir="down" />
        </button>
      </div>

      <p className={styles.hint}>
        Teclas: <kbd>W A S D</kbd> o flechas &nbsp;|&nbsp; <kbd>Space</kbd> para frenar
      </p>
    </div>
  );
}

function Arrow({ dir }: { dir: 'up' | 'down' | 'left' | 'right' }) {
  const paths: Record<string, string> = {
    up:    'M12 5l8 10H4z',
    down:  'M12 19l-8-10h16z',
    left:  'M5 12l10-8v16z',
    right: 'M19 12L9 4v16z',
  };
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor">
      <path d={paths[dir]} />
    </svg>
  );
}
