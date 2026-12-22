import { useLocation, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import './forja.css';

export default function ForjaNavBar() {
  const nav = useNavigate();
  const loc = useLocation();
  const cur = loc.pathname.split('/')[1] || 'hoy';

  const tabs = [
    { id: 'hoy', path: '/hoy', label: 'Hoy', icon: 'sparkles' },
    { id: 'entrenar', path: '/entrenar', label: 'Entrenar', icon: 'play' },
    { id: 'cerebro', path: '/cerebro', label: 'Mi Cerebro', icon: 'gear' },
  ];

  return (
    <nav className="fj-nav3" aria-label="Navegación principal">
      {tabs.map((t) => {
        const active =
          cur === t.id ||
          (t.id === 'cerebro' && cur === 'nutrition');
        return (
          <button
            key={t.id}
            type="button"
            className={active ? 'on' : ''}
            onClick={() => nav(t.path, { replace: true })}
          >
            <Icon name={t.icon} style={{ fontSize: 18 }} />
            <span>{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
