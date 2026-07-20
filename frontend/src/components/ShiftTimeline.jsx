import React from 'react';
import { motion } from 'framer-motion';
import { Truck, Coffee, Moon as MoonIcon, Wrench, Clock } from 'lucide-react';

const ShiftTimeline = ({ events, replayProgress = 1.0 }) => {
  if (!events || events.length === 0) return null;

  const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.04 } },
  };
  const item = {
    hidden: { opacity: 0, x: -12 },
    show: { opacity: 1, x: 0, transition: { duration: 0.3 } },
  };

  const statusConfig = {
    'Off Duty': {
      color: '#64748B',
      bg: 'bg-surface-100 dark:bg-surface-500/10',
      text: 'text-surface-600 dark:text-surface-400',
      border: 'border-surface-200 dark:border-surface-600',
      icon: Coffee,
    },
    'Sleeper Berth': {
      color: '#8B5CF6',
      bg: 'bg-purple-50 dark:bg-purple-500/10',
      text: 'text-purple-600 dark:text-purple-400',
      border: 'border-purple-200 dark:border-purple-500/30',
      icon: MoonIcon,
    },
    'Driving': {
      color: '#0EA5E9',
      bg: 'bg-brand-50 dark:bg-brand-500/10',
      text: 'text-brand-600 dark:text-brand-400',
      border: 'border-brand-200 dark:border-brand-500/30',
      icon: Truck,
    },
    'On Duty Not Driving': {
      color: '#F59E0B',
      bg: 'bg-warning-50 dark:bg-warning-500/10',
      text: 'text-warning-600 dark:text-warning-400',
      border: 'border-warning-200 dark:border-warning-500/30',
      icon: Wrench,
    },
  };

  const totalEvents = events.length;
  const activeIndex = Math.min(Math.floor(replayProgress * totalEvents), totalEvents - 1);

  return (
    <div className="card-flat p-5">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center">
            <Clock size={15} className="text-brand-500" />
          </div>
          <div>
            <h3 className="font-bold text-[var(--color-text)] text-sm">Shift Timeline</h3>
            <span className="text-[10px] text-[var(--color-muted)] font-medium">{events.length} events</span>
          </div>
        </div>

        {/* Status Legend */}
        <div className="hidden md:flex items-center gap-3">
          {Object.entries(statusConfig).map(([key, config]) => (
            <div key={key} className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full" style={{ background: config.color }} />
              <span className="text-[10px] text-[var(--color-muted)] font-medium">{key.split(' ')[0]}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="max-h-[420px] overflow-y-auto custom-scrollbar pr-1">
        <motion.div variants={container} initial="hidden" animate="show" className="space-y-2">
          {events.map((event, index) => {
            const isActive = index === activeIndex;
            const config = statusConfig[event.status] || statusConfig['Off Duty'];
            const StatusIcon = config.icon;
            const timeFormatted = new Date(event.start_time).toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: true,
            });

            return (
              <motion.div key={index} variants={item} className="relative pl-8">
                {/* Connector line */}
                {index < events.length - 1 && (
                  <div
                    className="absolute left-[15px] top-[32px] bottom-[-10px] w-[2px] rounded-full"
                    style={{ background: config.color, opacity: 0.2 }}
                  />
                )}

                {/* Dot */}
                <div className="absolute left-[8px] top-[12px]">
                  {isActive && (
                    <div
                      className="absolute inset-0 w-4 h-4 rounded-full animate-ping"
                      style={{ background: config.color, opacity: 0.3 }}
                    />
                  )}
                  <div
                    className="w-4 h-4 rounded-full border-[2.5px] border-white dark:border-[var(--color-surface)] relative z-10"
                    style={{
                      background: config.color,
                      boxShadow: isActive ? `0 0 0 3px ${config.color}30` : 'none',
                    }}
                  />
                </div>

                {/* Event Card */}
                <div className={`p-3.5 rounded-xl border transition-all duration-200 ${
                  isActive
                    ? `border-brand-200 dark:border-brand-500/30 bg-brand-50/50 dark:bg-brand-500/5 shadow-sm`
                    : `border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-border)] hover:shadow-xs`
                }`}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[var(--color-text)]">{timeFormatted}</span>
                      {isActive && (
                        <span className="text-[9px] font-bold text-brand-500 bg-brand-50 dark:bg-brand-500/10 px-1.5 py-0.5 rounded-md uppercase tracking-wider">Active</span>
                      )}
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${config.bg} ${config.text}`}>
                      {event.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-[var(--color-muted)]">
                    <span className="flex items-center gap-1">
                      <Clock size={11} />
                      {event.duration_hours?.toFixed(2)}h
                    </span>
                    <span className="truncate">{event.location}</span>
                  </div>

                  {event.remark && (
                    <div className="mt-2 text-xs text-[var(--color-text)] font-medium flex items-center gap-1.5">
                      <StatusIcon size={12} className="shrink-0" style={{ color: config.color }} />
                      {event.remark}
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </div>
  );
};

export default ShiftTimeline;
