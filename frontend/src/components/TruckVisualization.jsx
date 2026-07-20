import React from 'react';
import { motion } from 'framer-motion';
import { Truck, User, ShieldCheck, Package, Gauge, MapPin } from 'lucide-react';

const TruckVisualization = ({ tripData }) => {
  if (!tripData || !tripData.trip) return null;

  const { trip, ai_summary: ai } = tripData;
  const isCompliant = trip.hos_compliance_score === 100;
  const capacityPercent = 82; // Visual placeholder for enterprise look

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="card-flat p-6 overflow-hidden"
    >
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="section-title text-base">Vehicle Overview</h3>
          <p className="text-xs text-[var(--color-muted)] mt-0.5">Truck {trip.truck_number} · Trailer {trip.trailer_number}</p>
        </div>
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold ${
          isCompliant
            ? 'bg-success-50 dark:bg-success-500/10 text-success-600 dark:text-success-400 border border-success-100 dark:border-success-500/20'
            : 'bg-danger-50 dark:bg-danger-500/10 text-danger-600 dark:text-danger-400 border border-danger-100 dark:border-danger-500/20'
        }`}>
          <span className={`w-2 h-2 rounded-full ${isCompliant ? 'bg-success-500 animate-pulse-soft' : 'bg-danger-500'}`} />
          {isCompliant ? 'On Route' : 'Violation'}
        </div>
      </div>

      {/* Truck SVG */}
      <div className="relative my-4">
        <svg viewBox="0 0 800 200" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto">
          {/* Trailer */}
          <rect x="40" y="40" width="440" height="120" rx="6" fill="currentColor" className="text-white dark:text-surface-700" />
          <rect x="40" y="40" width="440" height="120" rx="6" stroke="currentColor" className="text-surface-200 dark:text-surface-600" strokeWidth="2" />

          {/* Trailer sections */}
          <line x1="150" y1="44" x2="150" y2="156" stroke="currentColor" className="text-surface-100 dark:text-surface-600" strokeWidth="1" strokeDasharray="4 3" />
          <line x1="260" y1="44" x2="260" y2="156" stroke="currentColor" className="text-surface-100 dark:text-surface-600" strokeWidth="1" strokeDasharray="4 3" />
          <line x1="370" y1="44" x2="370" y2="156" stroke="currentColor" className="text-surface-100 dark:text-surface-600" strokeWidth="1" strokeDasharray="4 3" />

          {/* Capacity fill */}
          <rect x="42" y="42" width={436 * capacityPercent / 100} height="116" rx="4" fill="#0EA5E9" opacity="0.08" />

          {/* Capacity text */}
          <text x="260" y="105" textAnchor="middle" fill="#0EA5E9" fontSize="28" fontWeight="800" fontFamily="Inter, sans-serif">{capacityPercent}%</text>
          <text x="260" y="125" textAnchor="middle" fill="currentColor" className="text-surface-400" fontSize="11" fontWeight="500" fontFamily="Inter, sans-serif">Capacity</text>

          {/* Cab */}
          <path d="M480 55 L480 160 L610 160 L610 100 L555 55 Z" fill="#0EA5E9" />
          <path d="M480 55 L480 160 L610 160 L610 100 L555 55 Z" fill="url(#truckCabGrad)" opacity="0.25" />

          {/* Window */}
          <path d="M496 68 L496 110 L580 110 L580 95 L545 68 Z" fill="white" opacity="0.25" rx="3" />

          {/* Door line */}
          <line x1="530" y1="68" x2="530" y2="155" stroke="white" strokeWidth="1" opacity="0.15" />

          {/* Headlight */}
          <rect x="603" y="120" width="10" height="16" rx="3" fill="#FBBF24" />

          {/* Mirror */}
          <rect x="605" y="75" width="14" height="10" rx="3" fill="currentColor" className="text-surface-500" />

          {/* Bumper */}
          <rect x="606" y="148" width="16" height="12" rx="3" fill="currentColor" className="text-surface-400" />

          {/* Hitch */}
          <circle cx="480" cy="130" r="6" fill="currentColor" className="text-surface-400" />

          {/* Wheels */}
          <circle cx="120" cy="165" r="20" fill="currentColor" className="text-surface-800 dark:text-surface-950" />
          <circle cx="120" cy="165" r="10" fill="currentColor" className="text-surface-400 dark:text-surface-600" />
          <circle cx="190" cy="165" r="20" fill="currentColor" className="text-surface-800 dark:text-surface-950" />
          <circle cx="190" cy="165" r="10" fill="currentColor" className="text-surface-400 dark:text-surface-600" />
          <circle cx="530" cy="165" r="20" fill="currentColor" className="text-surface-800 dark:text-surface-950" />
          <circle cx="530" cy="165" r="10" fill="currentColor" className="text-surface-400 dark:text-surface-600" />
          <circle cx="580" cy="165" r="20" fill="currentColor" className="text-surface-800 dark:text-surface-950" />
          <circle cx="580" cy="165" r="10" fill="currentColor" className="text-surface-400 dark:text-surface-600" />

          {/* Compliance indicator ring */}
          <circle cx="700" cy="100" r="35" fill="none" stroke="currentColor" className="text-surface-200 dark:text-surface-700" strokeWidth="5" />
          <circle
            cx="700" cy="100" r="35" fill="none"
            stroke={isCompliant ? '#10B981' : '#EF4444'}
            strokeWidth="5"
            strokeDasharray={`${trip.hos_compliance_score * 2.2} 220`}
            strokeLinecap="round"
            transform="rotate(-90 700 100)"
          />
          <text x="700" y="97" textAnchor="middle" fill={isCompliant ? '#10B981' : '#EF4444'} fontSize="16" fontWeight="800" fontFamily="Inter, sans-serif">{trip.hos_compliance_score}</text>
          <text x="700" y="113" textAnchor="middle" fill="currentColor" className="text-surface-400" fontSize="9" fontWeight="500" fontFamily="Inter, sans-serif">HOS</text>

          <defs>
            <linearGradient id="truckCabGrad" x1="480" y1="55" x2="610" y2="160" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FFFFFF" stopOpacity="0.5" />
              <stop offset="1" stopColor="#000000" stopOpacity="0.15" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Info Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
        <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--color-bg-subtle)] border border-[var(--color-border)]">
          <div className="w-8 h-8 rounded-lg bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center">
            <User size={14} className="text-brand-500" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] text-[var(--color-muted)] font-medium uppercase tracking-wider">Driver</div>
            <div className="text-sm font-semibold text-[var(--color-text)] truncate">{trip.driver_name}</div>
          </div>
        </div>
        <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--color-bg-subtle)] border border-[var(--color-border)]">
          <div className="w-8 h-8 rounded-lg bg-success-50 dark:bg-success-500/10 flex items-center justify-center">
            <Truck size={14} className="text-success-500" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] text-[var(--color-muted)] font-medium uppercase tracking-wider">Truck</div>
            <div className="text-sm font-semibold text-[var(--color-text)] truncate">{trip.truck_number}</div>
          </div>
        </div>
        <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--color-bg-subtle)] border border-[var(--color-border)]">
          <div className="w-8 h-8 rounded-lg bg-warning-50 dark:bg-warning-500/10 flex items-center justify-center">
            <Package size={14} className="text-warning-500" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] text-[var(--color-muted)] font-medium uppercase tracking-wider">Trailer</div>
            <div className="text-sm font-semibold text-[var(--color-text)] truncate">{trip.trailer_number}</div>
          </div>
        </div>
        <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--color-bg-subtle)] border border-[var(--color-border)]">
          <div className="w-8 h-8 rounded-lg bg-secondary-50 dark:bg-secondary-500/10 flex items-center justify-center">
            <MapPin size={14} className="text-secondary-500" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] text-[var(--color-muted)] font-medium uppercase tracking-wider">Trip</div>
            <div className="text-sm font-semibold text-[var(--color-text)] truncate">{trip.distance_miles?.toLocaleString()} mi</div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default TruckVisualization;
