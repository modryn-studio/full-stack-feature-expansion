import { useState } from 'react';
import { LoginForm } from '../components/LoginForm';
import { RegisterForm } from '../components/RegisterForm';

type AuthMode = 'login' | 'register';

export function AuthPage() {
  const [mode, setMode] = useState<AuthMode>('login');

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col justify-center items-center px-4">
      {/* Logo/Branding */}
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold text-indigo-600">🐛 Bug Tracker</h1>
        <p className="mt-2 text-gray-600">
          Track and manage your issues efficiently
        </p>
      </div>

      {/* Auth Forms */}
      {mode === 'login' ? (
        <LoginForm onSwitchToRegister={() => setMode('register')} />
      ) : (
        <RegisterForm onSwitchToLogin={() => setMode('login')} />
      )}

      {/* Footer */}
      <p className="mt-8 text-sm text-gray-500">
        A full-stack portfolio project
      </p>
    </div>
  );
}
