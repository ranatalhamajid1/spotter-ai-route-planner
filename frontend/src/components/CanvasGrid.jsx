import React, { useEffect, useRef } from 'react';

export default function CanvasGrid({ dailyLog, driverName, carrierName }) {
  const canvasRef = useRef(null);
  
  useEffect(() => {
    if (!dailyLog || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const scale = 2;
    const W = 1100, H = 850;
    
    canvas.width = W * scale;
    canvas.height = H * scale;
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    
    drawLog(ctx, dailyLog, driverName, carrierName);
  }, [dailyLog, driverName, carrierName]);
  
  const drawLog = (ctx, log, driverName, carrierName) => {
    const W = 1100, H = 850;
    const MARGIN_LEFT = 20, MARGIN_RIGHT = 20, MARGIN_TOP = 20;
    const HEADER_H = 220;
    const GRAPH_TOP = MARGIN_TOP + HEADER_H;
    const GRAPH_LEFT = 170;
    const GRAPH_RIGHT = W - MARGIN_RIGHT - 20;
    const GRAPH_W = GRAPH_RIGHT - GRAPH_LEFT;
    const ROW_H = 55;
    const GRAPH_H = ROW_H * 4;
    const GRAPH_BOTTOM = GRAPH_TOP + GRAPH_H;
    const SLOT_W = GRAPH_W / 96;
    const HOUR_W = GRAPH_W / 24;

    // Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // Outer border
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.strokeRect(MARGIN_LEFT, MARGIN_TOP, W - MARGIN_LEFT - MARGIN_RIGHT, H - MARGIN_TOP - 20);

    // Title
    ctx.fillStyle = '#000';
    ctx.font = 'bold 18px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText("DRIVER'S DAILY LOG", W/2, MARGIN_TOP + 24);
    ctx.font = '11px Inter, sans-serif';
    ctx.fillText('(ONE CALENDAR DAY — 24 HOURS)', W/2, MARGIN_TOP + 40);

    // Header Info
    ctx.font = '13px Inter, sans-serif';
    ctx.textAlign = 'left';
    
    const drawInfoRow = (label, value, x, y) => {
      ctx.fillStyle = '#666';
      ctx.fillText(label, x, y);
      ctx.fillStyle = '#000';
      ctx.fillText(value || '—', x + 120, y);
      ctx.beginPath();
      ctx.moveTo(x, y + 5);
      ctx.lineTo(x + 300, y + 5);
      ctx.strokeStyle = '#eee';
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    let leftY = MARGIN_TOP + 70;
    drawInfoRow("Date:", log.date, MARGIN_LEFT + 10, leftY); leftY += 25;
    drawInfoRow("From:", log.remarks?.[0]?.location || '-', MARGIN_LEFT + 10, leftY); leftY += 25;
    drawInfoRow("To:", log.remarks?.[log.remarks.length-1]?.location || '-', MARGIN_LEFT + 10, leftY); leftY += 25;
    drawInfoRow("Total Miles Driving:", log.total_miles?.toFixed(1), MARGIN_LEFT + 10, leftY); leftY += 25;
    drawInfoRow("Odometer:", '—', MARGIN_LEFT + 10, leftY);

    let rightY = MARGIN_TOP + 70;
    let rightX = W/2 + 50;
    drawInfoRow("Driver:", driverName, rightX, rightY); rightY += 25;
    drawInfoRow("Co-Driver:", '—', rightX, rightY); rightY += 25;
    drawInfoRow("Carrier:", carrierName, rightX, rightY); rightY += 25;
    drawInfoRow("Main Office:", 'Spotter Logistics HQ', rightX, rightY); rightY += 25;
    drawInfoRow("Truck/Tractor No.:", log.truck_number, rightX, rightY); rightY += 25;
    drawInfoRow("Trailer No.:", log.trailer_number, rightX, rightY);

    // Graph Background
    ctx.fillStyle = '#f9f9f9';
    ctx.fillRect(GRAPH_LEFT, GRAPH_TOP, GRAPH_W, GRAPH_H);

    // Row Labels
    ctx.fillStyle = '#000';
    ctx.font = '12px Inter, sans-serif';
    ctx.textAlign = 'right';
    const rows = ['1. Off Duty', '2. Sleeper Berth', '3. Driving', '4. On Duty Not Driving'];
    rows.forEach((label, i) => {
      ctx.fillText(label, GRAPH_LEFT - 5, GRAPH_TOP + i * ROW_H + ROW_H/2 + 4);
      if (i > 0) {
        ctx.beginPath();
        ctx.moveTo(GRAPH_LEFT, GRAPH_TOP + i * ROW_H);
        ctx.lineTo(GRAPH_RIGHT, GRAPH_TOP + i * ROW_H);
        ctx.strokeStyle = '#ccc';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    });

    // Grid lines & labels
    ctx.textAlign = 'center';
    const hourLabels = ['M','1','2','3','4','5','6','7','8','9','10','11','N','1','2','3','4','5','6','7','8','9','10','11','M'];
    
    for (let i = 0; i <= 24; i++) {
      const x = GRAPH_LEFT + i * HOUR_W;
      ctx.beginPath();
      ctx.moveTo(x, GRAPH_TOP);
      ctx.lineTo(x, GRAPH_BOTTOM);
      ctx.strokeStyle = '#ccc';
      ctx.lineWidth = 0.5;
      ctx.stroke();
      ctx.fillStyle = '#000';
      ctx.fillText(hourLabels[i], x, GRAPH_TOP - 5);
    }

    for (let i = 0; i <= 96; i++) {
      const x = GRAPH_LEFT + i * SLOT_W;
      ctx.beginPath();
      ctx.moveTo(x, GRAPH_TOP);
      ctx.lineTo(x, GRAPH_BOTTOM);
      ctx.strokeStyle = '#e5e5e5';
      ctx.lineWidth = 0.3;
      ctx.stroke();
    }

    // Graph border
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(GRAPH_LEFT, GRAPH_TOP, GRAPH_W, GRAPH_H);

    // Plot data
    const STATUS_ROWS = { 'Off Duty': 0, 'Sleeper Berth': 1, 'Driving': 2, 'On Duty Not Driving': 3, 'Sleeper': 1, 'On Duty': 3 };
    
    if (log.intervals && log.intervals.length === 96) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#000';
      ctx.beginPath();
      
      let prevRow = -1;
      
      for (let i = 0; i < 96; i++) {
        let status = log.intervals[i];
        if (status === 'Sleeper') status = 'Sleeper Berth';
        if (status === 'On Duty') status = 'On Duty Not Driving';
        
        const row = STATUS_ROWS[status] !== undefined ? STATUS_ROWS[status] : 0;
        const x1 = GRAPH_LEFT + i * SLOT_W;
        const x2 = GRAPH_LEFT + (i + 1) * SLOT_W;
        const y = GRAPH_TOP + row * ROW_H + ROW_H / 2;

        if (i === 0) {
          ctx.moveTo(x1, y);
        } else if (row !== prevRow) {
          const prevY = GRAPH_TOP + prevRow * ROW_H + ROW_H / 2;
          ctx.lineTo(x1, prevY);
          ctx.lineTo(x1, y);
        }
        
        ctx.lineTo(x2, y);
        prevRow = row;
      }
      ctx.stroke();
    }

    // Totals Table
    let tableY = GRAPH_BOTTOM + 20;
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#000';
    ctx.textAlign = 'center';
    
    const totalsCols = ['1. Off Duty', '2. Sleeper', '3. Driving', '4. On Duty', 'TOTAL HOURS'];
    const totalVals = [
      log.totals?.off_duty?.toFixed(2) || '0.00',
      log.totals?.sleeper?.toFixed(2) || '0.00',
      log.totals?.driving?.toFixed(2) || '0.00',
      log.totals?.on_duty?.toFixed(2) || '0.00',
      '24.00'
    ];

    let colW = 120;
    let tableX = GRAPH_LEFT;
    
    for (let i = 0; i < 5; i++) {
      ctx.strokeRect(tableX + i*colW, tableY, colW, 20);
      ctx.fillText(totalsCols[i], tableX + i*colW + colW/2, tableY + 14);
      ctx.strokeRect(tableX + i*colW, tableY + 20, colW, 20);
      ctx.fillText(totalVals[i], tableX + i*colW + colW/2, tableY + 34);
    }

    // Remarks
    let remY = GRAPH_BOTTOM + 80;
    ctx.textAlign = 'left';
    ctx.font = 'bold 12px Inter, sans-serif';
    ctx.fillText('REMARKS:', MARGIN_LEFT + 10, remY);
    ctx.font = '10px Inter, sans-serif';
    remY += 15;
    
    if (log.remarks) {
      log.remarks.slice(0, 8).forEach(remark => {
        ctx.fillText(`${remark.time} - ${remark.location} - ${remark.text}`, MARGIN_LEFT + 10, remY);
        remY += 16;
      });
    }

    // Certification
    ctx.font = '12px Inter, sans-serif';
    ctx.fillText('I hereby certify that my entries above are true and correct.', MARGIN_LEFT + 10, H - 60);
    ctx.fillText('Driver Signature: ________________________________', MARGIN_LEFT + 10, H - 35);
    ctx.fillText(`Driver: ${driverName}    Date: ${log.date}`, W/2, H - 35);
  };
  
  return <canvas ref={canvasRef} />;
}
