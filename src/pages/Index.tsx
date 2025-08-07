import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import SignIn from './auth/SignIn';
import SignUp from './auth/SignUp';
import Dashboard from './dashboard/Dashboard';
import MyTasks from './tasks/MyTasks';
import SetupLayer1 from './setup/SetupLayer1';
import SetupLayer2 from './setup/SetupLayer2';

type ViewType = 'signin' | 'signup' | 'dashboard' | 'tasks' | 'setup1' | 'setup2';

const Index = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const [currentView, setCurrentView] = useState<ViewType>('signin');

  // Handle authentication success
  const handleAuthSuccess = () => {
    if (isAdmin) {
      setCurrentView('dashboard');
    } else {
      setCurrentView('tasks');
    }
  };

  // If not authenticated, show auth pages
  if (!isAuthenticated) {
    if (currentView === 'signup') {
      return (
        <SignUp 
          onSwitchToSignIn={() => setCurrentView('signin')}
          onSuccess={handleAuthSuccess}
        />
      );
    }
    
    return (
      <SignIn 
        onSwitchToSignUp={() => setCurrentView('signup')}
        onSuccess={handleAuthSuccess}
      />
    );
  }

  // Authenticated views
  switch (currentView) {
    case 'dashboard':
      return <Dashboard />;
    case 'tasks':
      return <MyTasks />;
    case 'setup1':
      return <SetupLayer1 onNext={() => setCurrentView('setup2')} />;
    case 'setup2':
      return <SetupLayer2 onBack={() => setCurrentView('setup1')} onComplete={() => setCurrentView('dashboard')} />;
    default:
      return isAdmin ? <Dashboard /> : <MyTasks />;
  }
};

export default Index;
