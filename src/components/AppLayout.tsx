import { NavLink, Outlet } from 'react-router-dom';

export function AppLayout() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <h1>Home Garden</h1>
          <p>Напоминания о поливе растений по комнатам и поездкам.</p>
        </div>
        <nav className="nav" aria-label="Основная навигация">
          <NavLink to="/" end>
            Сегодня
          </NavLink>
          <NavLink to="/calendar">Календарь</NavLink>
          <NavLink to="/trip">Отъезд</NavLink>
          <NavLink to="/plants">Растения</NavLink>
          <NavLink to="/settings">Настройки</NavLink>
        </nav>
      </header>
      <Outlet />
    </div>
  );
}
