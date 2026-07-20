import React, { useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import axios from 'axios';
import LandingPage from './components/LandingPage';
import DashboardLayout from './components/DashboardLayout';

const queryClient = new QueryClient();
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function App() {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [view, setView] = useState('landing'); // 'landing' | 'dashboard'
  const [tripData, setTripData] = useState(null);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const toggleDarkMode = () => setIsDarkMode(!isDarkMode);

  const handleTripPlanned = (data) => {
    setTripData(data);
    setView('dashboard');
  };

  const loadPastTrip = async (tripId) => {
    try {
      const res = await axios.get(`${API_BASE}/api/trips/${tripId}/`);
      setTripData(res.data);
      setView('dashboard');
    } catch (err) {
      console.error("Failed to load past trip:", err);
    }
  };

  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen relative overflow-x-hidden">
        <AnimatePresence mode="wait">
          {view === 'landing' ? (
            <motion.div
              key="landing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="min-h-screen"
            >
              <LandingPage 
                onTripPlanned={handleTripPlanned} 
                isDarkMode={isDarkMode} 
                toggleDarkMode={toggleDarkMode} 
              />
            </motion.div>
          ) : (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="min-h-screen"
            >
              <DashboardLayout
                tripData={tripData}
                onBack={() => setView('landing')}
                isDarkMode={isDarkMode}
                toggleDarkMode={toggleDarkMode}
                onLoadPastTrip={loadPastTrip}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </QueryClientProvider>
  );
}

export default App;
