import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import {
  ChevronLeft, LayoutDashboard, Route, MapIcon, FileText,
  BarChart3, Settings, Bell, Search, Menu, X,
  Sun, Moon, Truck, User, Clock, CheckCircle2, History,
  Download, Printer
} from 'lucide-react';
import SummaryCards from './SummaryCards';
import TruckVisualization from './TruckVisualization';
import RouteMap from './RouteMap';
import AIPanel from './AIPanel';
import ShiftTimeline from './ShiftTimeline';
import LogBookView from './LogBookView';
import TripReplay from './TripReplay';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const sidebarItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'route', label: 'Route Planner', icon: Route },
  { id: 'trips', label: 'Trips', icon: MapIcon },
  { id: 'logs', label: 'Driver Logs', icon: FileText },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const DashboardLayout = ({ tripData, onBack, isDarkMode, toggleDarkMode, onLoadPastTrip }) => {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [replayProgress, setReplayProgress] = useState(1.0);

  const { data: recentTrips } = useQuery({
    queryKey: ['recentTrips'],
    queryFn: () => axios.get(`${API_BASE}/api/trips/recent/`).then(res => res.data)
  });

  const { data: fleetStats } = useQuery({
    queryKey: ['fleetStats'],
    queryFn: () => axios.get(`${API_BASE}/api/fleet/stats/`).then(res => res.data)
  });

  if (!tripData) {
    return (
      <div className="min-h-screen bg-[var(--color-bg)] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center">
            <Truck size={24} className="text-brand-500 animate-truck-drive" />
          </div>
          <p className="text-[var(--color-muted)] font-medium">Loading trip data...</p>
        </div>
      </div>
    );
  }

  const origin = tripData.route?.origin?.display_name?.split(',')[0] || '';
  const pickup = tripData.route?.pickup?.display_name?.split(',')[0] || '';
  const dropoff = tripData.route?.dropoff?.display_name?.split(',')[0] || '';

  return (
    <div className="min-h-screen bg-transparent flex">
      {/* ═══ Sidebar ═══ */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/30 z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      <aside className={`fixed lg:sticky top-0 left-0 z-50 lg:z-auto h-screen w-[280px] flex flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)] transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        {/* Sidebar Header */}
        <div className="flex items-center justify-between px-5 h-16 border-b border-[var(--color-border)] shrink-0">
          <button 
            onClick={onBack}
            className="flex items-center gap-3 text-left hover:opacity-80 transition-opacity"
          >
            <div className="w-8 h-8 rounded-xl overflow-hidden shadow-md shadow-brand-500/20 shrink-0">
              <img src="/favicon.png" alt="Spotter AI" className="w-full h-full object-cover" />
            </div>
            <div>
              <span className="font-bold text-[var(--color-text)] text-sm tracking-tight">Spotter AI</span>
              <span className="text-[var(--color-muted)] text-[9px] block leading-none mt-0.5 font-medium uppercase tracking-wider">Fleet Platform</span>
            </div>
          </button>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1.5 rounded-lg hover:bg-[var(--color-bg-subtle)] text-[var(--color-muted)]">
            <X size={18} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="py-4 px-3 space-y-0.5">
            <div className="mb-2 px-3">
              <span className="text-[10px] font-semibold text-[var(--color-muted)] uppercase tracking-widest">Navigation</span>
            </div>
            {sidebarItems.map(item => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => { setActiveSection(item.id); setSidebarOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group ${
                    isActive
                      ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 shadow-sm'
                      : 'text-[var(--color-muted)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-text)]'
                  }`}
                >
                  <item.icon size={18} className={isActive ? 'text-brand-500' : 'text-[var(--color-muted)] group-hover:text-[var(--color-text)]'} />
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Today's Fleet Stats */}
          <div className="px-5 py-4 border-t border-[var(--color-border)]">
             <div className="mb-3">
              <span className="text-[10px] font-semibold text-[var(--color-muted)] uppercase tracking-widest">Today's Fleet</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2 bg-[var(--color-bg-subtle)] rounded-lg text-center border border-[var(--color-border)]">
                <div className="text-[10px] text-[var(--color-muted)] uppercase">Trips</div>
                <div className="text-sm font-bold text-[var(--color-text)]">{fleetStats?.trips || 0}</div>
              </div>
              <div className="p-2 bg-[var(--color-bg-subtle)] rounded-lg text-center border border-[var(--color-border)]">
                <div className="text-[10px] text-[var(--color-muted)] uppercase">Completed</div>
                <div className="text-sm font-bold text-success-500">{fleetStats?.completed || 0}</div>
              </div>
              <div className="p-2 bg-[var(--color-bg-subtle)] rounded-lg text-center border border-[var(--color-border)]">
                <div className="text-[10px] text-[var(--color-muted)] uppercase">Drivers</div>
                <div className="text-sm font-bold text-[var(--color-text)]">{fleetStats?.drivers || 0}</div>
              </div>
              <div className="p-2 bg-[var(--color-bg-subtle)] rounded-lg text-center border border-[var(--color-border)]">
                <div className="text-[10px] text-[var(--color-muted)] uppercase">Vehicles</div>
                <div className="text-sm font-bold text-[var(--color-text)]">{fleetStats?.vehicles || 0}</div>
              </div>
            </div>
          </div>

          {/* Recent Trips */}
          <div className="px-5 py-4 border-t border-[var(--color-border)]">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[10px] font-semibold text-[var(--color-muted)] uppercase tracking-widest">Recent Trips</span>
              <History size={12} className="text-[var(--color-muted)]" />
            </div>
            <div className="space-y-2">
              {recentTrips?.slice(0, 5).map(trip => (
                <button 
                  key={trip.id} 
                  onClick={() => {
                    if (onLoadPastTrip) onLoadPastTrip(trip.id);
                  }}
                  className={`w-full text-left p-2.5 rounded-lg border text-xs group transition-colors ${tripData.trip?.id === trip.id ? 'bg-brand-50 border-brand-200 dark:bg-brand-500/10 dark:border-brand-500/20' : 'bg-[var(--color-surface)] border-[var(--color-border)] hover:bg-[var(--color-bg-subtle)]'}`}
                >
                  <div className="flex items-center gap-2 mb-1.5 truncate">
                    <span className="font-semibold text-[var(--color-text)]">{trip.origin.split(',')[0]}</span>
                    <ChevronLeft size={10} className="rotate-180 text-[var(--color-muted)]" />
                    <span className="font-semibold text-brand-500">{trip.dropoff_location.split(',')[0]}</span>
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-[10px] text-[var(--color-muted)] font-medium truncate pr-2">
                      {trip.driver ? trip.driver.name : trip.driver_name}
                    </span>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider shrink-0 ${trip.status === 'Completed' ? 'bg-success-100 text-success-600' : 'bg-brand-100 text-brand-600'}`}>
                      {trip.status}
                    </span>
                  </div>
                </button>
              ))}
              {(!recentTrips || recentTrips.length === 0) && (
                <div className="text-xs text-[var(--color-muted)] text-center py-2">No recent trips.</div>
              )}
            </div>
          </div>
        </nav>

        {/* Back Button */}
        <div className="p-4 border-t border-[var(--color-border)] shrink-0">
          <button
            onClick={onBack}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-muted)] hover:bg-brand-50 hover:text-brand-600 hover:border-brand-200 transition-all duration-150"
          >
            <ChevronLeft size={16} />
            New Route
          </button>
        </div>
      </aside>

      {/* ═══ Main Content Area ═══ */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation */}
        <header className="sticky top-0 z-30 h-16 flex items-center justify-between px-4 lg:px-6 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg hover:bg-[var(--color-bg-subtle)] text-[var(--color-muted)]">
              <Menu size={20} />
            </button>

            {/* Search */}
            <div className="hidden md:flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--color-bg-subtle)] border border-[var(--color-border)] w-72 text-sm text-[var(--color-muted)]">
              <Search size={15} />
              <span className="flex-1">Search routes, drivers...</span>
              <kbd className="px-1.5 py-0.5 rounded-md bg-[var(--color-surface)] border border-[var(--color-border)] text-[10px] font-mono font-semibold">⌘K</kbd>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Route breadcrumb */}
            <div className="hidden lg:flex items-center gap-1.5 text-xs text-[var(--color-muted)] font-medium mr-4">
              <span>{origin}</span>
              <ChevronLeft size={12} className="rotate-180" />
              <span>{pickup}</span>
              <ChevronLeft size={12} className="rotate-180" />
              <span className="text-brand-500 font-semibold">{dropoff}</span>
            </div>

            {/* Export Buttons */}
            {tripData.trip?.id && (
              <div className="hidden md:flex items-center gap-1 border-r border-[var(--color-border)] pr-2 mr-2">
                <button
                  onClick={() => window.open(`${API_BASE}/api/trips/${tripData.trip.id}/logs/export/csv/`, '_blank')}
                  className="p-2 rounded-xl hover:bg-[var(--color-bg-subtle)] text-[var(--color-muted)] hover:text-brand-500 transition-colors tooltip-trigger relative group"
                  aria-label="Export CSV"
                >
                  <Download size={18} />
                  <span className="absolute top-full mt-2 left-1/2 -translate-x-1/2 bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">CSV Logs</span>
                </button>
                <button
                  onClick={() => window.print()}
                  className="p-2 rounded-xl hover:bg-[var(--color-bg-subtle)] text-[var(--color-muted)] hover:text-brand-500 transition-colors tooltip-trigger relative group print:hidden"
                  aria-label="Print PDF"
                >
                  <Printer size={18} />
                  <span className="absolute top-full mt-2 left-1/2 -translate-x-1/2 bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">Print PDF</span>
                </button>
              </div>
            )}

            {/* Notifications */}
            <button className="relative p-2 rounded-xl hover:bg-[var(--color-bg-subtle)] text-[var(--color-muted)] hover:text-[var(--color-text)] transition-colors print:hidden">
              <Bell size={18} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-500 ring-2 ring-[var(--color-surface)]" />
            </button>

            {/* Theme Toggle */}
            <button
              onClick={toggleDarkMode}
              className="p-2 rounded-xl hover:bg-[var(--color-bg-subtle)] text-[var(--color-muted)] hover:text-[var(--color-text)] transition-colors print:hidden"
              aria-label="Toggle theme"
            >
              {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {/* Profile */}
            <div className="flex items-center gap-2.5 pl-3 ml-1 border-l border-[var(--color-border)]">
              {tripData.trip?.driver?.photo ? (
                <img src={tripData.trip.driver.photo} alt="Driver" className="w-8 h-8 rounded-full object-cover shadow-sm" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white text-xs font-bold shadow-sm">
                  {tripData.trip?.driver?.name?.charAt(0) || tripData.trip?.driver_name?.charAt(0) || 'D'}
                </div>
              )}
              <div className="hidden sm:block">
                <div className="text-sm font-semibold text-[var(--color-text)] leading-none">
                  {tripData.trip?.driver?.name || tripData.trip?.driver_name || 'Driver'}
                </div>
                <div className="text-[10px] text-[var(--color-muted)] mt-0.5">
                  {tripData.trip?.driver?.cdl_number ? `CDL: ${tripData.trip.driver.cdl_number}` : (tripData.trip?.carrier_name || 'Carrier')}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="p-4 lg:p-6"
            >
              {activeSection === 'dashboard' && (
                <DashboardContent tripData={tripData} replayProgress={replayProgress} setReplayProgress={setReplayProgress} />
              )}
              {activeSection === 'route' && (
                <div>
                  <h2 className="text-2xl font-bold text-[var(--color-text)] mb-6">Route Planner</h2>
                  <div className="grid lg:grid-cols-[1fr_380px] gap-5">
                    <RouteMap tripData={tripData} replayProgress={replayProgress} />
                    <AIPanel tripData={tripData} />
                  </div>
                  <TripReplay events={tripData.events} onProgressChange={setReplayProgress} />
                </div>
              )}
              {activeSection === 'trips' && (
                <div>
                  <h2 className="text-2xl font-bold text-[var(--color-text)] mb-6">Trip Events</h2>
                  <ShiftTimeline events={tripData.events} replayProgress={replayProgress} />
                </div>
              )}
              {activeSection === 'logs' && (
                <div>
                  <h2 className="text-2xl font-bold text-[var(--color-text)] mb-6">Driver Logs</h2>
                  <LogBookView
                    dailyLogs={tripData.daily_logs}
                    driverName={tripData.trip?.driver_name}
                    carrierName={tripData.trip?.carrier_name}
                  />
                </div>
              )}
              {activeSection === 'analytics' && (
                <div>
                  <h2 className="text-2xl font-bold text-[var(--color-text)] mb-6">Analytics & Compliance</h2>
                  <div className="grid lg:grid-cols-2 gap-5">
                    <AIPanel tripData={tripData} />
                    <TruckVisualization tripData={tripData} />
                  </div>
                </div>
              )}
              {activeSection === 'settings' && (
                <div>
                  <h2 className="text-2xl font-bold text-[var(--color-text)] mb-6">Settings</h2>
                  <div className="card p-6 max-w-xl">
                    <h3 className="font-semibold text-[var(--color-text)] mb-4">System Configuration</h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--color-bg-subtle)]">
                        <span className="text-sm text-[var(--color-text)]">Dark Mode</span>
                        <button onClick={toggleDarkMode} className={`w-11 h-6 rounded-full transition-colors duration-200 ${isDarkMode ? 'bg-brand-500' : 'bg-surface-300'}`}>
                          <div className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${isDarkMode ? 'translate-x-5.5' : 'translate-x-0.5'}`} />
                        </button>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--color-bg-subtle)]">
                        <span className="text-sm text-[var(--color-text)]">HOS Cycle</span>
                        <span className="text-sm font-semibold text-brand-500">70-Hour / 8-Day</span>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--color-bg-subtle)]">
                        <span className="text-sm text-[var(--color-text)]">Driver Type</span>
                        <span className="text-sm font-semibold text-[var(--color-text)]">Property Carrying</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};

/* ═══ Dashboard Main Content ═══ */
import RouteSummary from './RouteSummary';
import HOSWarning from './HOSWarning';

const DashboardContent = ({ tripData, replayProgress, setReplayProgress }) => (
  <div className="space-y-5">
    {/* Page Header */}
    <div>
      <h1 className="text-2xl font-bold text-[var(--color-text)]">Dashboard</h1>
      <p className="text-sm text-[var(--color-muted)] mt-0.5">
        {tripData.route?.origin?.display_name?.split(',')[0]} → {tripData.route?.pickup?.display_name?.split(',')[0]} → {tripData.route?.dropoff?.display_name?.split(',')[0]}
      </p>
    </div>

    {/* Quick Summaries */}
    <RouteSummary tripData={tripData} />
    <HOSWarning tripData={tripData} />

    {/* KPI Cards */}
    <SummaryCards trip={tripData.trip} aiSummary={tripData.ai_summary} />

    {/* Truck Visualization */}
    <TruckVisualization tripData={tripData} />

    {/* Map + AI Panel */}
    <div className="grid lg:grid-cols-[1fr_380px] gap-5">
      <div className="space-y-4">
        <RouteMap tripData={tripData} replayProgress={replayProgress} />
        <TripReplay events={tripData.events} onProgressChange={setReplayProgress} />
      </div>
      <div className="space-y-5">
        <AIPanel tripData={tripData} />
      </div>
    </div>

    {/* Timeline */}
    <ShiftTimeline events={tripData.events} replayProgress={replayProgress} />

    {/* Driver Logs */}
    <div>
      <h2 className="text-xl font-bold text-[var(--color-text)] mb-4">Driver Logs</h2>
      <LogBookView
        dailyLogs={tripData.daily_logs}
        driverName={tripData.trip?.driver_name}
        carrierName={tripData.trip?.carrier_name}
      />
    </div>
  </div>
);

export default DashboardLayout;
