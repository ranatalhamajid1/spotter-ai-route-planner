import React from 'react';
import { Route, MapPin, Clock, Navigation, AlertTriangle, ShieldCheck, Zap } from 'lucide-react';
import { motion } from 'framer-motion';

export default function RouteSummary({ tripData }) {
  if (!tripData || !tripData.trip) return null;

  const { trip, form_data: formData, ai_summary: ai } = tripData;
  const origin = trip.origin?.split(',')[0] || '';
  const pickup = trip.pickup?.split(',')[0] || '';
  const dropoff = trip.dropoff?.split(',')[0] || '';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="card p-6 border-l-4 border-l-brand-500 mb-6 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-bg-subtle)]"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Route size={18} className="text-brand-500" />
          <h2 className="text-lg font-bold text-[var(--color-text)]">Trip Overview</h2>
        </div>
        {trip.legal ? (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-50 dark:bg-success-500/10 border border-success-100 dark:border-success-500/20 text-success-600 dark:text-success-400 text-xs font-bold">
            <ShieldCheck size={14} /> FMCSA Compliant
          </div>
        ) : (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-danger-50 dark:bg-danger-500/10 border border-danger-100 dark:border-danger-500/20 text-danger-600 dark:text-danger-400 text-xs font-bold">
            <AlertTriangle size={14} /> HOS Violation Risk
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 mb-6 bg-[var(--color-surface)] border border-[var(--color-border)] p-3 rounded-xl">
        <div className="flex items-center gap-2 flex-1">
          <div className="w-2 h-2 rounded-full bg-brand-500" />
          <span className="font-semibold text-sm text-[var(--color-text)] truncate">{origin}</span>
        </div>
        <div className="h-px bg-surface-200 dark:bg-surface-700 flex-1" />
        <div className="flex items-center gap-2 flex-1 justify-center">
          <div className="w-2 h-2 rounded-full bg-warning-500" />
          <span className="font-semibold text-sm text-[var(--color-text)] truncate">{pickup}</span>
        </div>
        <div className="h-px bg-surface-200 dark:bg-surface-700 flex-1" />
        <div className="flex items-center gap-2 flex-1 justify-end">
          <div className="w-2 h-2 rounded-full bg-success-500" />
          <span className="font-semibold text-sm text-[var(--color-text)] truncate">{dropoff}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-3 bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)]">
          <div className="text-xs text-[var(--color-muted)] font-medium mb-1 flex items-center gap-1.5"><Navigation size={12}/> Distance</div>
          <div className="text-lg font-bold text-[var(--color-text)]">{trip.distance_miles.toLocaleString()} <span className="text-sm font-medium text-[var(--color-muted)]">mi</span></div>
        </div>
        <div className="p-3 bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)]">
          <div className="text-xs text-[var(--color-muted)] font-medium mb-1 flex items-center gap-1.5"><Clock size={12}/> Est. Drive Time</div>
          <div className="text-lg font-bold text-[var(--color-text)]">{trip.duration_hours} <span className="text-sm font-medium text-[var(--color-muted)]">h</span></div>
        </div>
        <div className="p-3 bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)]">
          <div className="text-xs text-[var(--color-muted)] font-medium mb-1 flex items-center gap-1.5"><Zap size={12}/> Est. Fuel Cost</div>
          <div className="text-lg font-bold text-[var(--color-text)]">${ai?.estimated_fuel_cost?.toLocaleString() || '0'}</div>
        </div>
        <div className="p-3 bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)]">
          <div className="text-xs text-[var(--color-muted)] font-medium mb-1 flex items-center gap-1.5"><MapPin size={12}/> Required Stops</div>
          <div className="text-lg font-bold text-[var(--color-text)]">
            {(ai?.rest_breaks || 0) + (ai?.fuel_stops || 0)} <span className="text-sm font-medium text-[var(--color-muted)]">total</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
