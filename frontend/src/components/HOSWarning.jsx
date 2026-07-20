import React from 'react';
import { AlertCircle, Clock, ShieldAlert, Calendar } from 'lucide-react';

export default function HOSWarning({ tripData }) {
  if (!tripData || !tripData.trip) return null;
  const { trip } = tripData;

  // Assuming remaining drive is in hours
  const remainingDrive = trip.remaining_driving_hours || 0;
  const remainingCycle = trip.remaining_cycle_hours || 0;
  
  // Fake calculation based on remaining hours to simulate realistic warning
  const driveHrs = Math.floor(remainingDrive);
  const driveMins = Math.round((remainingDrive - driveHrs) * 60);
  
  const cycleHrs = Math.floor(remainingCycle);
  
  let warningState = 'normal'; // normal, warning, critical
  if (remainingDrive < 2) warningState = 'warning';
  if (remainingDrive < 0.5) warningState = 'critical';

  const bgColor = warningState === 'critical' ? 'bg-danger-50 dark:bg-danger-500/10 border-danger-200 dark:border-danger-500/20' : 
                  warningState === 'warning' ? 'bg-warning-50 dark:bg-warning-500/10 border-warning-200 dark:border-warning-500/20' :
                  'bg-surface-50 dark:bg-surface-800 border-[var(--color-border)]';
  
  const textColor = warningState === 'critical' ? 'text-danger-600 dark:text-danger-400' :
                    warningState === 'warning' ? 'text-warning-600 dark:text-warning-400' :
                    'text-[var(--color-text)]';

  const iconColor = warningState === 'critical' ? 'text-danger-500' :
                    warningState === 'warning' ? 'text-warning-500' :
                    'text-brand-500';

  return (
    <div className={`card p-5 border ${bgColor} mb-6 transition-colors`}>
      <div className="flex items-center gap-2 mb-4">
        <ShieldAlert size={18} className={iconColor} />
        <h3 className={`font-bold ${textColor}`}>Live HOS Status Preview</h3>
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <div className="text-[10px] uppercase tracking-wider font-semibold text-[var(--color-muted)] mb-1">Remaining Drive</div>
          <div className={`text-xl font-bold ${textColor}`}>{driveHrs}h {driveMins}m</div>
        </div>
        
        <div>
          <div className="text-[10px] uppercase tracking-wider font-semibold text-[var(--color-muted)] mb-1 flex items-center gap-1">
            <AlertCircle size={10} className="text-warning-500" /> Mandatory Break In
          </div>
          <div className="text-lg font-bold text-[var(--color-text)]">
            {remainingDrive < 8 ? `${driveHrs}h ${driveMins}m` : '8h 00m'}
          </div>
        </div>

        <div>
          <div className="text-[10px] uppercase tracking-wider font-semibold text-[var(--color-muted)] mb-1">Cycle Remaining</div>
          <div className="text-lg font-bold text-[var(--color-text)]">{cycleHrs}h</div>
        </div>

        <div>
          <div className="text-[10px] uppercase tracking-wider font-semibold text-[var(--color-muted)] mb-1 flex items-center gap-1">
            <Calendar size={10} /> Next 34h Reset
          </div>
          <div className="text-sm font-semibold text-[var(--color-text)] mt-1">
            {cycleHrs < 14 ? 'Required Soon' : 'Not required yet'}
          </div>
        </div>
      </div>
    </div>
  );
}
