import './App.css';
import { WindowProvider } from './context/WindowContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Desktop } from './components/Desktop';
import { Login } from './components/Login';

function AppContent() {
  const { user } = useAuth();
  
  if (!user) {
    return <Login />;
  }

  return (
    <WindowProvider>
      <Desktop />
    </WindowProvider>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
