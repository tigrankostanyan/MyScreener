import * as THREE from 'three';

export function createKeyboardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 420;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = '#07090e';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const rows = [
    { count: 14, h: 36, y: 18 },
    { count: 14, h: 52, y: 64 },
    { count: 14, h: 52, y: 126 },
    { count: 13, h: 52, y: 188 },
    { count: 12, h: 52, y: 250 },
    { count: 10, h: 56, y: 312 },
  ];

  const padX = 22;
  const usableW = canvas.width - padX * 2;
  const gap = 8;

  rows.forEach((row, rIdx) => {
    let curX = padX;
    for (let c = 0; c < row.count; c++) {
      let weight = 1;
      if (rIdx === 5 && c === 4) weight = 4.6; // Spacebar
      else if (rIdx === 4 && (c === 0 || c === row.count - 1)) weight = 1.8;
      else if (rIdx === 3 && (c === 0 || c === row.count - 1)) weight = 1.5;
      else if (rIdx === 1 && c === row.count - 1) weight = 1.5;

      const totalWeight =
        row.count +
        (rIdx === 5 ? 3.6 : rIdx === 4 ? 1.6 : rIdx === 3 ? 1.0 : rIdx === 1 ? 0.5 : 0);
      const keyW = ((usableW - gap * (row.count - 1)) * weight) / totalWeight;

      const grad = ctx.createLinearGradient(curX, row.y, curX, row.y + row.h);
      grad.addColorStop(0, '#161a23');
      grad.addColorStop(1, '#0d1017');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(curX, row.y, keyW, row.h, 6);
      ctx.fill();

      ctx.strokeStyle = 'rgba(188, 239, 255, 0.11)';
      ctx.lineWidth = 1;
      ctx.stroke();

      if (rIdx === 0 && c === row.count - 1) {
        ctx.strokeStyle = 'rgba(180, 195, 215, 0.28)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(curX + keyW * 0.5, row.y + row.h * 0.5, 11, 0, Math.PI * 2);
        ctx.stroke();
      } else if (!(rIdx === 5 && c === 4)) {
        ctx.fillStyle = 'rgba(210, 238, 255, 0.28)';
        ctx.fillRect(curX + keyW * 0.38, row.y + row.h * 0.46, keyW * 0.24, 2.5);
      }

      curX += keyW + gap;
    }
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createSpeakerGrilleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(4, 6, 10, 0.72)';

  const cols = 10;
  const rows = 58;
  const padX = 16;
  const padY = 18;
  const stepX = (canvas.width - padX * 2) / (cols - 1);
  const stepY = (canvas.height - padY * 2) / (rows - 1);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const offsetX = r % 2 === 0 ? 0 : stepX * 0.5;
      const x = padX + c * stepX + offsetX;
      const y = padY + r * stepY;
      if (x <= canvas.width - padX + 2) {
        ctx.beginPath();
        ctx.arc(x, y, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createBackdropTextTexture(locale: 'en' | 'ru' = 'en'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 260;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const grad = ctx.createLinearGradient(0, 36, 0, 215);
  grad.addColorStop(0, 'rgba(210, 245, 255, 0.52)');
  grad.addColorStop(0.55, 'rgba(36, 196, 232, 0.22)');
  grad.addColorStop(1, 'rgba(3, 5, 10, 0)');

  ctx.fillStyle = grad;
  ctx.font = '800 94px ui-sans-serif, system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    locale === 'ru' ? 'ТЕРМИНАЛ ПОТОКА L2' : 'L2 ORDER FLOW TERMINAL',
    canvas.width * 0.5,
    130
  );

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createDashboardWindowCanvas(locale: 'en' | 'ru' = 'en') {
  const isRu = locale === 'ru';
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 920;
  const ctx = canvas.getContext('2d');

  const chartPts = [
    { x: 0, y: 200 },
    { x: 54, y: 186 },
    { x: 108, y: 142 },
    { x: 162, y: 164 },
    { x: 216, y: 112 },
    { x: 270, y: 130 },
    { x: 324, y: 82 },
    { x: 378, y: 142 },
    { x: 432, y: 94 },
    { x: 486, y: 110 },
    { x: 540, y: 48 },
    { x: 594, y: 138 },
    { x: 648, y: 112 },
    { x: 702, y: 64 },
    { x: 760, y: 36 },
  ];

  const feedNodes = [
    { label: 'BTC', color: '#F7931A' },
    { label: 'ETH', color: '#627EEA' },
    { label: 'SOL', color: '#14F195' },
    { label: 'SUI', color: '#24C4E8' },
    { label: 'BNB', color: '#F3BA2F' },
    { label: 'NVDA', color: '#0ECB81' },
    { label: 'XRP', color: '#24C4E8' },
    { label: 'AVAX', color: '#E84142' },
  ];

  const wallRows = [
    { pair: 'BTC/USDT', side: 'Bid Wall', val: '+$6.42M', up: true },
    { pair: 'ETH/USDT', side: 'Bid Wall', val: '+$4.18M', up: true },
    { pair: 'SOL/USDT', side: 'Whale', val: '+$2.95M', up: true },
    { pair: 'XRP/USDT', side: 'Ask Wall', val: '-$1.84M', up: false },
    { pair: 'NVDA/USD', side: 'Block', val: '+$9.40M', up: true },
    { pair: 'SUI/USDT', side: 'Bid Wall', val: '+$1.48M', up: true },
    { pair: 'AVAX/USDT', side: 'Ask Wall', val: '-$1.12M', up: false },
    { pair: 'BNB/USDT', side: 'Bid Wall', val: '+$2.10M', up: true },
  ];

  const drawFrame = (timeSec: number) => {
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;

    ctx.clearRect(0, 0, W, H);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(2, 2, W - 4, H - 4, 30);
    ctx.fillStyle = '#060B15';
    ctx.fill();
    ctx.clip();

    const topGlow = ctx.createRadialGradient(W * 0.5, 0, 20, W * 0.5, 0, 620);
    topGlow.addColorStop(0, 'rgba(36, 196, 232, 0.08)');
    topGlow.addColorStop(1, 'rgba(6, 11, 21, 0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, W, 300);

    const topLine = ctx.createLinearGradient(0, 0, W, 0);
    topLine.addColorStop(0, 'rgba(36,196,232,0)');
    topLine.addColorStop(0.5, 'rgba(36,196,232,0.75)');
    topLine.addColorStop(1, 'rgba(36,196,232,0)');
    ctx.fillStyle = topLine;
    ctx.fillRect(60, 2, W - 120, 2.5);

    const topBarH = 74;
    ctx.fillStyle = 'rgba(255,255,255,0.018)';
    ctx.fillRect(0, 0, W, topBarH);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fillRect(0, topBarH, W, 1.5);

    const iconGrad = ctx.createLinearGradient(26, 18, 66, 58);
    iconGrad.addColorStop(0, '#24C4E8');
    iconGrad.addColorStop(1, '#168FD6');
    ctx.fillStyle = iconGrad;
    ctx.beginPath();
    ctx.roundRect(26, 18, 38, 38, 10);
    ctx.fill();

    ctx.strokeStyle = '#03050A';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(34, 38);
    ctx.lineTo(40, 38);
    ctx.lineTo(44, 28);
    ctx.lineTo(48, 46);
    ctx.lineTo(52, 36);
    ctx.lineTo(57, 36);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#64748B';
    ctx.font = '600 16px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('»', 80, 37);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 16px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(isRu ? 'Обзор' : 'Dashboard', 100, 37);

    ctx.fillStyle = 'rgba(14,203,129,0.12)';
    ctx.beginPath();
    ctx.roundRect(204, 24, 114, 26, 13);
    ctx.fill();
    ctx.strokeStyle = 'rgba(14,203,129,0.32)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#0ECB81';
    ctx.beginPath();
    ctx.arc(220, 37, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText(isRu ? '250 мс LIVE' : '250ms LIVE', 231, 38);

    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.beginPath();
    ctx.roundRect(W - 635, 19, 210, 36, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.stroke();
    ctx.fillStyle = '#64748B';
    ctx.font = '400 14px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(isRu ? 'Поиск пары...' : 'Search pair...', W - 598, 37);

    ctx.fillStyle = '#03050A';
    ctx.beginPath();
    ctx.roundRect(W - 410, 17, 336, 40, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.stroke();

    const tabs = isRu
      ? ['Обзор', 'Скринер', 'Стены', 'L2 Фокус']
      : ['Dashboard', 'Screener', 'Walls', 'L2 Focus'];
    tabs.forEach((tb, i) => {
      const tx = W - 404 + i * 82;
      if (i === 0) {
        ctx.fillStyle = 'rgba(36,196,232,0.18)';
        ctx.beginPath();
        ctx.roundRect(tx, 21, 88, 32, 10);
        ctx.fill();
        ctx.strokeStyle = 'rgba(36,196,232,0.42)';
        ctx.stroke();
      }
      ctx.fillStyle = i === 0 ? '#BCEFFF' : '#94A3B8';
      ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tb, tx + 44, 37);
    });
    ctx.textAlign = 'left';

    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.beginPath();
    ctx.arc(W - 42, 37, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.stroke();
    ctx.fillStyle = '#24C4E8';
    ctx.beginPath();
    ctx.arc(W - 35, 30, 3.5, 0, Math.PI * 2);
    ctx.fill();

    const railW = 72;
    ctx.fillStyle = 'rgba(4, 7, 15, 0.85)';
    ctx.fillRect(0, topBarH + 1, railW, H - topBarH);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(railW, topBarH + 1, 1.5, H - topBarH);

    for (let i = 0; i < 4; i++) {
      const sy = topBarH + 26 + i * 56;
      if (i === 0) {
        ctx.fillStyle = 'rgba(36,196,232,0.18)';
        ctx.beginPath();
        ctx.roundRect(16, sy, 40, 40, 12);
        ctx.fill();
        ctx.strokeStyle = 'rgba(36,196,232,0.42)';
        ctx.stroke();
      }
      ctx.strokeStyle = i === 0 ? '#BCEFFF' : '#475569';
      ctx.lineWidth = 2;
      ctx.strokeRect(29, sy + 13, 14, 14);
    }

    const ix = railW + 28;
    const iy = topBarH + 28;
    const iw = W - railW - 56;
    const gap = 20;
    const cardW = (iw - gap * 2) / 3;
    const cardH = 248;

    ctx.fillStyle = 'rgba(255,255,255,0.022)';
    ctx.beginPath();
    ctx.roundRect(ix, iy, cardW, cardH, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.075)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 15px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(
      isRu ? 'Отслеживаемая ликвидность' : 'Tracked Institutional Liquidity',
      ix + 26,
      iy + 38
    );

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 40px ui-monospace, monospace';
    ctx.fillText('$48,620,450', ix + 26, iy + 96);

    ctx.fillStyle = 'rgba(14,203,129,0.16)';
    ctx.beginPath();
    ctx.roundRect(ix + 318, iy + 82, 64, 26, 13);
    ctx.fill();
    ctx.fillStyle = '#0ECB81';
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('+4.8%', ix + 350, iy + 96);
    ctx.textAlign = 'left';

    const btnW = (cardW - 64) / 2;
    const btnY = iy + 168;
    const btnGrad = ctx.createLinearGradient(ix + 26, btnY, ix + 26 + btnW, btnY);
    btnGrad.addColorStop(0, '#24C4E8');
    btnGrad.addColorStop(1, '#0ECB81');
    ctx.fillStyle = btnGrad;
    ctx.beginPath();
    ctx.roundRect(ix + 26, btnY, btnW, 48, 13);
    ctx.fill();
    ctx.fillStyle = '#03050A';
    ctx.font = '700 15px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isRu ? 'Стены L2' : 'Scan Walls', ix + 26 + btnW * 0.5, btnY + 25);

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(ix + 38 + btnW, btnY, btnW, 48, 13);
    ctx.fill();
    ctx.fillStyle = '#050811';
    ctx.fillText(isRu ? 'Скринер Live' : 'Live Screener', ix + 38 + btnW * 1.5, btnY + 25);
    ctx.textAlign = 'left';

    const c2x = ix + cardW + gap;
    ctx.fillStyle = 'rgba(255,255,255,0.022)';
    ctx.beginPath();
    ctx.roundRect(c2x, iy, cardW, cardH, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.075)';
    ctx.stroke();

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 15px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(isRu ? 'Активные потоки ликвидности' : 'Active Liquidity Streams', c2x + 26, iy + 38);
    ctx.fillStyle = '#24C4E8';
    ctx.font = '600 12px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(isRu ? '10+ БИРЖ' : '10+ EXCHANGES', c2x + cardW - 26, iy + 38);
    ctx.textAlign = 'left';

    feedNodes.forEach((node, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const nx = c2x + 68 + col * ((cardW - 136) / 3);
      const ny = iy + 102 + row * 82;
      const orbGrad = ctx.createRadialGradient(nx - 8, ny - 8, 4, nx, ny, 28);
      orbGrad.addColorStop(0, node.color);
      orbGrad.addColorStop(1, `${node.color}55`);
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(nx, ny, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 13px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(node.label, nx, ny + 1);
    });
    ctx.textAlign = 'left';

    const c3x = ix + (cardW + gap) * 2;
    const promoGrad = ctx.createLinearGradient(c3x, iy, c3x + cardW, iy + cardH);
    promoGrad.addColorStop(0, '#24C4E8');
    promoGrad.addColorStop(0.55, '#168FD6');
    promoGrad.addColorStop(1, '#0D5B9E');
    ctx.fillStyle = promoGrad;
    ctx.beginPath();
    ctx.roundRect(c3x, iy, cardW, cardH, 20);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(c3x, iy, cardW, cardH, 20);
    ctx.clip();
    ctx.translate(c3x + cardW - 44, iy + cardH - 36);
    ctx.rotate(0.22);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.roundRect(-72, -72, 144, 144, 28);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = 'rgba(3,5,10,0.78)';
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.fillText(isRu ? 'ДВИЖОК 250 МС' : '250MS ENGINE', c3x + 26, iy + 38);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 26px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(
      isRu ? 'Мгновенные алерты стен' : 'Instant Whale & Wall Alerts',
      c3x + 26,
      iy + 106
    );
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '400 15px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(
      isRu
        ? 'Telegram, Email и HMAC-вебхуки быстрее 50 мс.'
        : 'Telegram, Email & HMAC Webhooks in <50ms.',
      c3x + 26,
      iy + 142
    );
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText(
      isRu ? 'СПОТ И БЕССРОЧНЫЕ ФЬЮЧЕРСЫ LIVE' : 'LIVE ACROSS SPOT & PERPETUALS',
      c3x + 26,
      iy + 210
    );

    const botY = iy + cardH + gap;
    const botH = H - botY - 28;
    const leftW = iw * 0.58;
    const rightW = iw - leftW - gap;

    ctx.fillStyle = 'rgba(4, 8, 18, 0.92)';
    ctx.beginPath();
    ctx.roundRect(ix, botY, leftW, botH, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.075)';
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 18px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(
      isRu ? 'График ликвидности и потока ордеров' : 'Liquidity & Order Flow Chart',
      ix + 26,
      botY + 38
    );
    ctx.fillStyle = '#94A3B8';
    ctx.font = '400 14px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(
      isRu
        ? 'Агрегированное давление bid/ask в реальном времени'
        : 'Real-time aggregated bid/ask pressure',
      ix + 26,
      botY + 62
    );

    const filters = isRu
      ? ['Все', 'Стены Bid', 'Стены Ask', 'Всплески']
      : ['All', 'Bid Walls', 'Ask Walls', 'Whale Spikes'];
    let fx = ix + leftW - 324;
    filters.forEach((f, idx) => {
      const fw = idx === 0 ? 44 : idx === 3 ? 98 : 78;
      ctx.fillStyle = idx === 0 ? '#24C4E8' : 'rgba(255,255,255,0.04)';
      ctx.beginPath();
      ctx.roundRect(fx, botY + 24, fw, 30, 9);
      ctx.fill();
      ctx.fillStyle = idx === 0 ? '#03050A' : '#94A3B8';
      ctx.font = idx === 0 ? '700 12px ui-sans-serif, system-ui, sans-serif' : '500 12px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(f, fx + fw * 0.5, botY + 40);
      fx += fw + 8;
    });
    ctx.textAlign = 'left';

    const px0 = ix + 28;
    const py0 = botY + 114;
    const chartH = 260;
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    [40, 105, 170, 235].forEach((gy) => {
      ctx.beginPath();
      ctx.moveTo(px0, py0 + gy);
      ctx.lineTo(ix + leftW - 28, py0 + gy);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    const areaGrad = ctx.createLinearGradient(0, py0, 0, py0 + chartH);
    areaGrad.addColorStop(0, 'rgba(36,196,232,0.34)');
    areaGrad.addColorStop(0.65, 'rgba(14,203,129,0.08)');
    areaGrad.addColorStop(1, 'rgba(3,5,10,0)');

    ctx.beginPath();
    ctx.moveTo(px0, py0 + chartH);
    chartPts.forEach((pt, idx) => {
      const liveY = idx === chartPts.length - 1 ? pt.y + Math.sin(timeSec * 2.2) * 5 : pt.y;
      ctx.lineTo(px0 + pt.x, py0 + liveY);
    });
    ctx.lineTo(px0 + chartPts[chartPts.length - 1].x, py0 + chartH);
    ctx.closePath();
    ctx.fillStyle = areaGrad;
    ctx.fill();

    const lineGrad = ctx.createLinearGradient(px0, 0, px0 + 760, 0);
    lineGrad.addColorStop(0, '#168FD6');
    lineGrad.addColorStop(0.55, '#24C4E8');
    lineGrad.addColorStop(1, '#0ECB81');

    ctx.beginPath();
    chartPts.forEach((pt, idx) => {
      const liveY = idx === chartPts.length - 1 ? pt.y + Math.sin(timeSec * 2.2) * 5 : pt.y;
      if (idx === 0) ctx.moveTo(px0 + pt.x, py0 + liveY);
      else ctx.lineTo(px0 + pt.x, py0 + liveY);
    });
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 3.5;
    ctx.lineJoin = 'round';
    ctx.stroke();

    const lastPt = chartPts[chartPts.length - 1];
    const peakY = py0 + lastPt.y + Math.sin(timeSec * 2.2) * 5;
    ctx.fillStyle = 'rgba(36,196,232,0.28)';
    ctx.beginPath();
    ctx.arc(px0 + lastPt.x, peakY, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#BCEFFF';
    ctx.beginPath();
    ctx.arc(px0 + lastPt.x, peakY, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(ix + leftW - 144, botY + 104, 116, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#050811';
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('$96,428.50', ix + leftW - 86, botY + 120);
    ctx.textAlign = 'left';

    const times = ['00:00', '04:00', '08:00', '12:00', '16:00', 'LIVE'];
    times.forEach((tm, idx) => {
      const tx = px0 + (idx * (leftW - 56)) / (times.length - 1);
      ctx.fillStyle = idx === times.length - 1 ? '#24C4E8' : '#64748B';
      ctx.font = '600 12px ui-monospace, monospace';
      ctx.textAlign = idx === 0 ? 'left' : idx === times.length - 1 ? 'right' : 'center';
      ctx.fillText(tm, tx, botY + botH - 22);
    });
    ctx.textAlign = 'left';

    const rx = ix + leftW + gap;
    ctx.fillStyle = 'rgba(4, 8, 18, 0.92)';
    ctx.beginPath();
    ctx.roundRect(rx, botY, rightW, botH, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.075)';
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 18px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(isRu ? 'Последние стены ликвидности' : 'Latest Institutional Walls', rx + 26, botY + 38);
    ctx.fillStyle = '#0ECB81';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(isRu ? 'ПОТОК LIVE' : 'STREAMING', rx + rightW - 26, botY + 38);
    ctx.textAlign = 'left';

    wallRows.forEach((r, idx) => {
      const ry = botY + 90 + idx * 49;
      if (idx > 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(rx + 24, ry - 24, rightW - 48, 1);
      }
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 15px ui-monospace, monospace';
      ctx.fillText(r.pair, rx + 26, ry);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '400 14px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(r.side, rx + rightW * 0.52, ry);

      ctx.fillStyle = r.up ? '#0ECB81' : '#F6465D';
      ctx.font = '700 15px ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(r.val, rx + rightW - 26, ry);
      ctx.textAlign = 'left';
    });

    ctx.restore();

    ctx.strokeStyle = 'rgba(188,239,255,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(2, 2, W - 4, H - 4, 30);
    ctx.stroke();
  };

  drawFrame(0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  return { texture, drawFrame };
}
