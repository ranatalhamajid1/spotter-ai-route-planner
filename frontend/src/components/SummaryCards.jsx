import React from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Map, Clock, Navigation, AlertTriangle, Truck, Zap, Calendar, MapPin, Gauge } from 'lucide-react';

export default function SummaryCards({ trip }) {
  if (!trip) return null;

  const cards = [
    // Primary Cards
    {
      label: 'FMCSA Compliance',
      value: trip.legal ? '100%' : 'Warning',
      icon: trip.legal ? ShieldCheck : AlertTriangle,
      color: trip.legal ? 'text-success-500' : 'text-danger-500',
      bg: trip.legal ? 'bg-success-50 dark:bg-success-500/10' : 'bg-danger-50 dark:bg-danger-500/10',
      border: trip.legal ? 'border-success-100 dark:border-success-500/20' : 'border-danger-100 dark:border-danger-500/20',
      type: 'primary'
    },
    {
      label: 'Estimated Arrival',
      value: trip.eta_formatted || 'Pending',
      icon: Calendar,
      color: 'text-brand-500',
      bg: 'bg-brand-50 dark:bg-brand-500/10',
      border: 'border-brand-100 dark:border-brand-500/20',
      type: 'primary'
    },
    {
      label: 'Total Distance',
      value: `${trip.distance_miles.toLocaleString()} mi`,
      icon: Navigation,
      color: 'text-secondary-500',
      bg: 'bg-secondary-50 dark:bg-secondary-500/10',
      border: 'border-secondary-100 dark:border-secondary-500/20',
      type: 'primary'
    },
    {
      label: 'Est. Fuel Required',
      value: `${trip.estimated_fuel_gallons?.toLocaleString() || 0} gal`,
      icon: Zap,
      color: 'text-warning-500',
      bg: 'bg-warning-50 dark:bg-warning-500/10',
      border: 'border-warning-100 dark:border-warning-500/20',
      type: 'primary'
    },
    {
      label: 'Payload Status',
      value: `${trip.cargo_weight_lbs?.toLocaleString() || 0} lbs`,
      icon: Truck,
      color: 'text-indigo-500',
      bg: 'bg-indigo-50 dark:bg-indigo-500/10',
      border: 'border-indigo-100 dark:border-indigo-500/20',
      type: 'primary'
    },
    {
      label: 'Trip Status',
      value: trip.status || 'Scheduled',
      icon: Map,
      color: 'text-surface-600 dark:text-surface-300',
      bg: 'bg-surface-100 dark:bg-surface-800',
      border: 'border-surface-200 dark:border-surface-700',
      type: 'primary'
    },
    
    // Secondary Cards
    {
      label: 'Vehicle Assigned',
      value: trip.truck_number,
      icon: Gauge,
      color: 'text-surface-500',
      bg: 'bg-[var(--color-surface)]',
      border: 'border-[var(--color-border)]',
      type: 'secondary'
    },
    {
      label: 'Trailer Assigned',
      value: trip.trailer_number,
      icon: Package,
      color: 'text-surface-500',
      bg: 'bg-[var(--color-surface)]',
      border: 'border-[var(--color-border)]',
      type: 'secondary'
    },
    {
      label: 'Driver Assigned',
      value: trip.driver_name,
      icon: User,
      color: 'text-surface-500',
      bg: 'bg-[var(--color-surface)]',
      border: 'border-[var(--color-border)]',
      type: 'secondary'
    },
    {
      label: 'Priority',
      value: trip.priority || 'Standard',
      icon: AlertTriangle,
      color: 'text-surface-500',
      bg: 'bg-[var(--color-surface)]',
      border: 'border-[var(--color-border)]',
      type: 'secondary'
    }
  ];

  const primaryCards = cards.filter(c => c.type === 'primary');
  const secondaryCards = cards.filter(c => c.type === 'secondary');

  return (
    <div className="space-y-4 mb-6">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {primaryCards.map((card, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className={`card p-4 border ${card.bg} ${card.border}`}
          >
            <div className="flex items-center gap-2 mb-2">
              <card.icon size={14} className={card.color} />
              <h3 className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted)] truncate">{card.label}</h3>
            </div>
            <div className={`text-lg font-bold ${card.color.includes('text-surface') ? 'text-[var(--color-text)]' : card.color} truncate`}>
              {card.value}
            </div>
          </motion.div>
        ))}
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {secondaryCards.map((card, i) => (
          <motion.div
            key={`sec-${i}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + (i * 0.05) }}
            className={`card p-3 border ${card.bg} ${card.border} flex items-center justify-between`}
          >
            <div className="flex items-center gap-2">
              <card.icon size={14} className={card.color} />
              <span className="text-xs font-medium text-[var(--color-muted)]">{card.label}</span>
            </div>
            <div className="text-sm font-semibold text-[var(--color-text)]">{card.value}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// Missing imports patch for Lucide
import { Package, User } from 'lucide-react';
