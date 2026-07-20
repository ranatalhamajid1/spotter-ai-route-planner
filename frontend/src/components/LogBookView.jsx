import React, { useState, useRef } from 'react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { FileText, Download, Printer, Image as ImageIcon, ChevronRight, ZoomIn, ZoomOut, FileJson, FileSpreadsheet } from 'lucide-react';
import { motion } from 'framer-motion';
import CanvasGrid from './CanvasGrid';

const LogBookView = ({ dailyLogs, driverName, carrierName }) => {
  const [activeTab, setActiveTab] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(100);
  const containerRef = useRef(null);

  if (!dailyLogs || dailyLogs.length === 0) return null;

  const activeLog = dailyLogs[activeTab];

  const handleDownloadPNG = async () => {
    const canvasEl = document.querySelector('canvas');
    if (canvasEl) {
      const dataUrl = canvasEl.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `log_${activeLog.date}.png`;
      link.href = dataUrl;
      link.click();
    }
  };

  const handleDownloadPDF = async () => {
    const canvasEl = document.querySelector('canvas');
    if (canvasEl) {
      const dataUrl = canvasEl.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'px',
        format: [1100, 850],
      });
      pdf.addImage(dataUrl, 'PNG', 0, 0, 1100, 850);
      pdf.save(`log_${activeLog.date}.pdf`);
    }
  };

  const handleDownloadCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Date,Day,Status,StartTime,EndTime,Duration,Location\n";
    
    activeLog.events?.forEach(evt => {
      const row = `${activeLog.date},${activeLog.day_number},"${evt.status}","${evt.start_time}","${evt.end_time}",${evt.duration_hours},"${evt.location}"`;
      csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `log_${activeLog.date}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(activeLog, null, 2));
    const link = document.createElement("a");
    link.setAttribute("href", dataStr);
    link.setAttribute("download", `log_${activeLog.date}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="card-flat overflow-hidden"
    >
      {/* Header */}
      <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4 p-4 border-b border-[var(--color-border)] bg-[var(--color-bg-subtle)]">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center">
              <FileText size={15} className="text-brand-500" />
            </div>
            <div>
              <h3 className="font-bold text-[var(--color-text)] text-sm">FMCSA Daily Log</h3>
              <span className="text-[10px] text-[var(--color-muted)] font-medium">Form 395 · {driverName}</span>
            </div>
          </div>

          {/* Day Tabs */}
          <div className="flex flex-wrap gap-1.5 ml-2 border-l border-[var(--color-border)] pl-4">
            {dailyLogs.map((log, i) => (
              <button
                key={i}
                onClick={() => setActiveTab(i)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 ${
                  activeTab === i
                    ? 'bg-brand-500 text-white shadow-sm shadow-brand-500/20'
                    : 'text-[var(--color-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text)] border border-transparent hover:border-[var(--color-border)]'
                }`}
              >
                Day {log.day_number || i + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-3 xl:gap-2">
          
          {/* Zoom Controls */}
          <div className="flex items-center bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg p-0.5">
            {[75, 100, 125, 150].map(level => (
              <button
                key={level}
                onClick={() => setZoomLevel(level)}
                className={`px-2 py-1 text-[10px] font-bold rounded ${zoomLevel === level ? 'bg-brand-100 text-brand-600 dark:bg-brand-500/20 dark:text-brand-400' : 'text-[var(--color-muted)] hover:text-[var(--color-text)]'}`}
              >
                {level}%
              </button>
            ))}
          </div>

          <div className="h-6 w-px bg-[var(--color-border)] my-auto hidden sm:block"></div>

          <button
            onClick={handleDownloadCSV}
            title="Export CSV"
            className="btn-ghost text-xs gap-1.5 border border-[var(--color-border)] rounded-lg px-2.5 py-1.5"
          >
            <FileSpreadsheet size={13} className="text-success-500" />
            <span className="hidden sm:inline">CSV</span>
          </button>
          
          <button
            onClick={handleDownloadJSON}
            title="Export JSON"
            className="btn-ghost text-xs gap-1.5 border border-[var(--color-border)] rounded-lg px-2.5 py-1.5"
          >
            <FileJson size={13} className="text-warning-500" />
            <span className="hidden sm:inline">JSON</span>
          </button>

          <button
            onClick={handleDownloadPNG}
            title="Export PNG"
            className="btn-ghost text-xs gap-1.5 border border-[var(--color-border)] rounded-lg px-2.5 py-1.5"
          >
            <ImageIcon size={13} className="text-indigo-500" />
            <span className="hidden sm:inline">PNG</span>
          </button>

          <button
            onClick={handleDownloadPDF}
            title="Export PDF"
            className="btn-ghost text-xs gap-1.5 border border-[var(--color-border)] rounded-lg px-2.5 py-1.5"
          >
            <Download size={13} className="text-danger-500" />
            <span className="hidden sm:inline">PDF</span>
          </button>
          
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-sm shadow-brand-500/20 hover:shadow-md transition-all duration-150"
          >
            <Printer size={13} />
            <span className="hidden sm:inline">Print</span>
          </button>
        </div>
      </div>

      {/* Canvas Area */}
      <div className="p-4 sm:p-6 overflow-x-auto custom-scrollbar bg-surface-100 dark:bg-surface-900 print:bg-white print:p-0">
        <div 
          className="mx-auto transition-all duration-300 origin-top"
          style={{ transform: `scale(${zoomLevel / 100})`, width: 'max-content' }}
        >
          <div ref={containerRef} className="w-[1100px] bg-white shadow-card-lg rounded-lg overflow-hidden print:shadow-none print:rounded-none">
            <CanvasGrid
              dailyLog={activeLog}
              driverName={driverName}
              carrierName={carrierName}
            />
          </div>
        </div>
      </div>

      {/* Footer metadata */}
      <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--color-border)] bg-[var(--color-bg-subtle)] mt-2">
        <div className="flex items-center gap-4 text-[11px] text-[var(--color-muted)]">
          <span>Date: <strong className="text-[var(--color-text)]">{activeLog.date}</strong></span>
          <span>Miles: <strong className="text-[var(--color-text)]">{activeLog.total_miles?.toFixed(1)}</strong></span>
          <span>Driving: <strong className="text-[var(--color-text)]">{activeLog.totals?.driving?.toFixed(2)}h</strong></span>
        </div>
        <div className="flex items-center gap-1 text-[10px] text-[var(--color-muted)] font-medium">
          <span>FMCSA Compliant</span>
          <ChevronRight size={12} />
        </div>
      </div>
    </motion.div>
  );
};

export default LogBookView;
