import React from 'react';
import { motion } from 'framer-motion';
import {
  Clock, RotateCcw, DollarSign, TrendingUp, Fuel, Leaf,
  AlertTriangle, Moon, MapPin, ShieldCheck, Zap
} from 'lucide-react';

const AIPanel = ({ tripData }) => {
  if (!tripData || !tripData.ai_summary) {
    return (
      <div className="card-flat p-6 space-y-4">
        <div className="skeleton h-6 w-40 rounded-lg" />
        <div className="skeleton h-16 w-full rounded-lg" />
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="skeleton h-14 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  const { ai_summary: ai, trip } = tripData;
  const isCompliant = ai.legal_status === 'Compliant' || ai.legal_status === 'Legal';

  const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.05 } },
  };
  const item = {
    hidden: { opacity: 0, y: 8 },
    show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  };

  const getRiskStyle = (risk) => {
    if (risk?.toLowerCase().includes('low')) return 'bg-success-50 dark:bg-success-500/10 text-success-600 dark:text-success-400';
    if (risk?.toLowerCase().includes('high')) return 'bg-danger-50 dark:bg-danger-500/10 text-danger-600 dark:text-danger-400';
    return 'bg-warning-50 dark:bg-warning-500/10 text-warning-600 dark:text-warning-400';
  };

  const metrics = [
    { icon: Clock, label: 'Remaining Drive', value: `${trip.remaining_driving_hours?.toFixed(1)}h` },
    { icon: RotateCcw, label: 'Remaining Cycle', value: `${trip.remaining_cycle_hours?.toFixed(1)}h` },
    { icon: DollarSign, label: 'Fuel Cost', value: `$${ai.estimated_fuel_cost?.toFixed(0)}` },
    { icon: TrendingUp, label: 'Efficiency', value: `${ai.driving_efficiency}%` },
    { icon: Fuel, label: 'Fuel Stops', value: `${ai.fuel_stops}` },
    { icon: Leaf, label: 'Carbon Est.', value: `${ai.carbon_estimate_lbs?.toFixed(0)} lbs` },
    { icon: Moon, label: 'Rest Breaks', value: `${ai.rest_breaks}` },
  ];

  return (
    <div className="card-flat p-5 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
          isCompliant
            ? 'bg-success-50 dark:bg-success-500/10'
            : 'bg-danger-50 dark:bg-danger-500/10'
        }`}>
          <ShieldCheck size={18} className={isCompliant ? 'text-success-500' : 'text-danger-500'} />
        </div>
        <div>
          <h3 className="font-bold text-[var(--color-text)] text-sm">{isCompliant ? 'FMCSA Compliant' : 'Violation Risk'}</h3>
          <span className="text-[10px] text-[var(--color-muted)] font-medium uppercase tracking-wider">AI Intelligence</span>
        </div>
        <div className="ml-auto">
          <Zap size={14} className="text-brand-500" />
        </div>
      </div>

      {/* Summary */}
      <p className="text-sm text-[var(--color-muted)] leading-relaxed mb-5 p-3 rounded-xl bg-[var(--color-bg-subtle)] border border-[var(--color-border)]">
        {ai.summary_text}
      </p>

      {/* Metrics Grid */}
      <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-2 gap-2.5 flex-1">
        {metrics.map((metric) => (
          <motion.div
            key={metric.label}
            variants={item}
            className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[var(--color-bg-subtle)] border border-[var(--color-border)] hover:border-brand-200 dark:hover:border-brand-500/20 transition-colors duration-150"
          >
            <metric.icon size={14} className="text-[var(--color-muted)] shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] text-[var(--color-muted)] font-medium truncate">{metric.label}</div>
              <div className="text-sm font-bold text-[var(--color-text)]">{metric.value}</div>
            </div>
          </motion.div>
        ))}

        {/* Delay Risk - special */}
        <motion.div
          variants={item}
          className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[var(--color-bg-subtle)] border border-[var(--color-border)]"
        >
          <AlertTriangle size={14} className="text-warning-500 shrink-0" />
          <div className="min-w-0">
            <div className="text-[10px] text-[var(--color-muted)] font-medium">Delay Risk</div>
            <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${getRiskStyle(ai.delay_risk)}`}>
              {ai.delay_risk}
            </span>
          </div>
        </motion.div>
      </motion.div>

      {/* Recommended Rest */}
      <div className="mt-4 pt-4 border-t border-[var(--color-border)] flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center shrink-0">
          <MapPin size={14} className="text-brand-500" />
        </div>
        <div className="min-w-0">
          <div className="text-[10px] text-[var(--color-muted)] font-medium uppercase tracking-wider">Recommended Rest</div>
          <div className="text-sm font-semibold text-[var(--color-text)] truncate">{ai.recommended_rest_location || 'N/A'}</div>
        </div>
      </div>
    </div>
  );
};

export default AIPanel;
