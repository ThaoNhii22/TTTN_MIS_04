import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastProvider';
import AppRouter from './routes/AppRouter';
import ChristmasSnow from './components/ChristmasSnow';

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppRouter />
        <ChristmasSnow />
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
