import logo from './logo.svg';
import './App.css';
import CalendarApp from './Calendar';

function App() {
  return (
    <div className="App">
      <header className="App-header">
        <img src={logo} className="App-logo" alt="logo" />
      </header>
      <CalendarApp />
    </div>
  );
}

export default App;
