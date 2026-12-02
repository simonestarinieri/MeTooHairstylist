import logo from './logo.jpg';
import './App.css';
import CalendarApp from './Calendar';

export default function App() {
  return (
    <div className="App">
      <header className="app-header">
        <img src={logo} className="app-logo" alt="Me-Too hair salon for him & her" />
        <span className="app-title">Agenda appuntamenti</span>
      </header>
      <CalendarApp />
    </div>
  );
}
