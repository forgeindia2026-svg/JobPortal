// Shared GPS + Selfie Camera stamping utilities for Attendance components

export function formatIstStampString() {
  const now = new Date();
  const weekday = now.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long' });
  const datePart = now.toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata', day: '2-digit', month: '2-digit', year: 'numeric' });
  const timePart = now.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true }).toUpperCase();
  return `${weekday}, ${datePart} ${timePart} GMT +05:30`;
}

function wrapCanvasText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function stampGpsPhotoOnCanvas(sourceEl, sourceWidth, sourceHeight, gpsInfo) {
  const targetW = 760;
  const aspect = sourceHeight && sourceWidth ? sourceHeight / sourceWidth : 0.75;
  const targetH = Math.max(480, Math.round(targetW * aspect));
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');

  ctx.drawImage(sourceEl, 0, 0, targetW, targetH);

  const pad = 14;
  const cardH = 142;
  const cardX = pad;
  const cardY = targetH - cardH - pad;
  const cardW = targetW - pad * 2;

  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.80)';
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(cardX, cardY, cardW, cardH, 12) : ctx.rect(cardX, cardY, cardW, cardH);
  ctx.fill();

  const pillW = 146;
  const pillH = 22;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(cardX + cardW - pillW, cardY - pillH - 4, pillW, pillH, 6) : ctx.rect(cardX + cardW - pillW, cardY - pillH - 4, pillW, pillH);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('📍 FIC GPS Camera', cardX + cardW - pillW + 10, cardY - 10);

  const mapX = cardX + 10;
  const mapY = cardY + 12;
  const mapSize = cardH - 24;
  ctx.fillStyle = '#d1fae5';
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(mapX, mapY, mapSize, mapSize, 8) : ctx.rect(mapX, mapY, mapSize, mapSize);
  ctx.fill();

  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(mapX, mapY + mapSize * 0.35);
  ctx.lineTo(mapX + mapSize, mapY + mapSize * 0.65);
  ctx.moveTo(mapX + mapSize * 0.4, mapY);
  ctx.lineTo(mapX + mapSize * 0.55, mapY + mapSize);
  ctx.stroke();

  ctx.fillStyle = 'rgba(37, 99, 235, 0.25)';
  ctx.beginPath();
  ctx.moveTo(mapX + mapSize * 0.5, mapY + mapSize * 0.5);
  ctx.lineTo(mapX + mapSize * 0.28, mapY + mapSize * 0.85);
  ctx.lineTo(mapX + mapSize * 0.72, mapY + mapSize * 0.85);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(mapX + mapSize * 0.5, mapY + mapSize * 0.44, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mapX + mapSize * 0.5, mapY + mapSize * 0.44, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
  ctx.fillRect(mapX + 4, mapY + mapSize - 20, mapSize - 8, 16);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText('GPS Map', mapX + 14, mapY + mapSize - 8);

  const textX = mapX + mapSize + 14;
  const maxTextW = cardW - mapSize - 34;
  let y = cardY + 26;

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px sans-serif';
  const headline = gpsInfo?.headline || (gpsInfo?.lat ? `Lat ${gpsInfo.lat.toFixed(4)}, Long ${gpsInfo.lng.toFixed(4)}` : 'Location Proof');
  ctx.fillText(headline, textX, y, maxTextW);
  y += 18;

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '12px sans-serif';
  const addrLines = wrapCanvasText(ctx, gpsInfo?.fullAddress || 'Address fetching from GPS...', maxTextW).slice(0, 2);
  addrLines.forEach((line) => {
    ctx.fillText(line, textX, y, maxTextW);
    y += 16;
  });

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 12px sans-serif';
  const latStr = gpsInfo?.lat !== null && gpsInfo?.lat !== undefined ? Number(gpsInfo.lat).toFixed(6) : 'N/A';
  const lngStr = gpsInfo?.lng !== null && gpsInfo?.lng !== undefined ? Number(gpsInfo.lng).toFixed(6) : 'N/A';
  ctx.fillText(`Lat ${latStr}°  Long ${lngStr}°`, textX, y + 4, maxTextW);
  y += 20;

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '11px sans-serif';
  ctx.fillText(formatIstStampString(), textX, y + 4, maxTextW);
  ctx.restore();

  return canvas.toDataURL('image/jpeg', 0.84);
}
