import api from '../api/axiosConfig';

export type PriceTier = 1 | 2 | 3;
export type EmissionMode = 'ambos' | 'termica' | 'digital';

/**
 * Obtiene el precio correspondiente al nivel seleccionado (Precio 1 por defecto, Precio 2 o Precio 3).
 * Si el Precio 2 o 3 no está configurado (<= 0), retorna el Precio 1 por defecto.
 */
export function getProductPriceByTier(product: any, tier: PriceTier): number {
  const p1 = Number(product?.price ?? product?.price_1 ?? 0);
  const p2 = Number(product?.price_2 ?? 0);
  const p3 = Number(product?.price_3 ?? 0);

  if (tier === 2 && p2 > 0) return p2;
  if (tier === 3 && p3 > 0) return p3;
  return p1;
}

export interface PrintableSaleData {
  id: number | string;
  invoiceNumber?: string;
  controlNumber?: string;
  createdAt?: string;
  currency: 'USD' | 'LOCAL' | 'VES' | string;
  exchangeRate: number;
  paymentMethod: string;
  customer?: {
    name?: string;
    tax_id?: string;
    address?: string;
    phone?: string;
    email?: string;
  } | null;
  items: Array<{
    sku?: string;
    name: string;
    quantity: number;
    unitPrice: number; // en USD base
    discount?: number;
    taxExempt?: boolean;
    priceTier?: PriceTier;
  }>;
  subtotalUsd: number;
  exemptUsd?: number;
  taxUsd: number;
  igtfUsd: number;
  totalUsd: number;
}

/**
 * Imprime el Recibo / Comprobante para Impresora Térmica (80mm / 58mm) renderizado
 * directamente en HTML5 <canvas> (mapa de bits a 203 DPI: 576px / 384px) para que
 * el driver térmico en Windows imprima exactamente igual que en pantalla, sin
 * sustitución de fuentes ni caracteres corruptos, y sin textos fiscales SENIAT.
 */
export function printThermalTicketVenezuela(sale: PrintableSaleData, tenant: any, widthMm: 80 | 58 = 80) {
  const win = window.open('', '_blank', `width=${widthMm === 80 ? 400 : 320},height=760`);
  if (!win) {
    window.open(`${api.defaults.baseURL}/sales/${sale.id}/ticket`, '_blank');
    return;
  }

  const rate = Number(sale.exchangeRate || 1);
  const isVes = sale.currency === 'LOCAL' || sale.currency === 'VES';
  const mult = isVes ? rate : 1;
  const sym = isVes ? 'Bs.' : '$';
  const invNum = sale.invoiceNumber || String(sale.id).padStart(8, '0');
  const dateStr = sale.createdAt ? new Date(sale.createdAt).toLocaleString('es-VE') : new Date().toLocaleString('es-VE');

  const payload = {
    widthMm,
    canvasWidth: widthMm === 80 ? 576 : 384,
    logoUrl: tenant?.logo_url || '',
    companyName: (tenant?.name || 'EMPRESA S.A.').toUpperCase(),
    companyRif: (tenant?.tax_id || 'J-00000000-0').toUpperCase(),
    companyAddress: tenant?.address || '',
    companyPhone: tenant?.phone || '',
    invNum,
    dateStr,
    customerName: (sale.customer?.name || 'CONSUMIDOR FINAL').toUpperCase(),
    customerRif: (sale.customer?.tax_id || 'V-00000000-0').toUpperCase(),
    customerAddress: sale.customer?.address || '',
    customerPhone: sale.customer?.phone || '',
    items: sale.items.map((item) => {
      const discFactor = 1 - Number(item.discount || 0) / 100;
      const unitVal = item.unitPrice * discFactor * mult;
      const lineTotal = item.quantity * unitVal;
      const tierBadge = item.priceTier && item.priceTier > 1 ? ` [P${item.priceTier}]` : '';
      return {
        title: `${item.name}${tierBadge}`,
        detail: `${item.quantity} x ${sym}${unitVal.toFixed(2)}${item.discount ? ` (-${item.discount}%)` : ''}`,
        total: `${sym}${lineTotal.toFixed(2)}`,
      };
    }),
    exemptStr: (sale.exemptUsd || 0) * mult > 0 ? `${sym}${((sale.exemptUsd || 0) * mult).toFixed(2)}` : '',
    subtotalStr: `${sym}${(sale.subtotalUsd * mult).toFixed(2)}`,
    taxStr: sale.taxUsd * mult > 0.001 ? `${sym}${(sale.taxUsd * mult).toFixed(2)}` : '',
    igtfStr: sale.igtfUsd * mult > 0.001 ? `${sym}${(sale.igtfUsd * mult).toFixed(2)}` : '',
    totalStr: `${sym}${(sale.totalUsd * mult).toFixed(2)}`,
    totalBsStr: `Bs. ${(sale.totalUsd * rate).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    rateStr: `Tasa BCV: Bs. ${rate.toFixed(2)} / USD`,
  };

  const payloadJson = JSON.stringify(payload).replace(/</g, '\\u003c');

  win.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Recibo #${invNum}</title>
        <style>
          @page { size: ${widthMm}mm auto; margin: 1mm; }
          * { box-sizing: border-box; }
          html, body {
            margin: 0;
            padding: 0;
            background: #f1f5f9;
            font-family: 'Segoe UI', Arial, sans-serif;
          }
          .no-print {
            text-align: center;
            padding: 10px 8px;
            background: #fff;
            border-bottom: 1px solid #e2e8f0;
            position: sticky;
            top: 0;
          }
          .ticket-wrap {
            width: ${widthMm - 4}mm;
            margin: 8px auto;
            background: #fff;
            box-shadow: 0 2px 10px rgba(0,0,0,0.08);
          }
          #ticket-canvas, #ticket-img {
            width: 100%;
            height: auto;
            display: block;
          }
          @media print {
            html, body { background: #fff !important; }
            .no-print { display: none !important; }
            .ticket-wrap {
              width: ${widthMm - 4}mm;
              margin: 0;
              box-shadow: none;
            }
          }
        </style>
      </head>
      <body>
        <div class="no-print">
          <button onclick="window.print()" style="padding:8px 16px;font-weight:700;cursor:pointer;border-radius:8px;border:1px solid #cbd5e1;background:#fff;">
            🖨️ Imprimir Recibo (${widthMm}mm)
          </button>
        </div>
        <div class="ticket-wrap">
          <canvas id="ticket-canvas"></canvas>
          <img id="ticket-img" style="display:none;" alt="Recibo" />
        </div>
        <script>
          const DATA = ${payloadJson};

          function wrapLines(ctx, text, maxWidth) {
            if (!text) return [];
            const words = String(text).trim().split(' ').filter(Boolean);
            const lines = [];
            let cur = '';
            for (const w of words) {
              const test = cur ? cur + ' ' + w : w;
              if (ctx.measureText(test).width > maxWidth && cur) {
                lines.push(cur);
                cur = w;
              } else {
                cur = test;
              }
            }
            if (cur) lines.push(cur);
            return lines;
          }

          function drawTicket(logoImg) {
            const W = DATA.canvasWidth;
            const PAD = Math.round(W * 0.04);
            const INNER = W - PAD * 2;
            const SCALE = W / 576;
            const fs = (px) => Math.max(12, Math.round(px * SCALE));
            const FONT = '"Segoe UI", Arial, Helvetica, sans-serif';

            const measureCanvas = document.createElement('canvas');
            measureCanvas.width = W;
            const mctx = measureCanvas.getContext('2d');

            // Primera pasada: calcular altura total exacta
            const ops = [];
            let y = Math.round(16 * SCALE);

            let logoBottomY = 0;
            if (logoImg && logoImg.naturalWidth > 0) {
              const maxLogoW = Math.round(W * 0.48);
              const maxLogoH = Math.round(115 * SCALE);
              const ratio = Math.min(maxLogoW / logoImg.naturalWidth, maxLogoH / logoImg.naturalHeight);
              const lw = Math.round(logoImg.naturalWidth * ratio);
              const lh = Math.round(logoImg.naturalHeight * ratio);
              const logoY = y;
              ops.push((ctx) => ctx.drawImage(logoImg, Math.round((W - lw) / 2), logoY, lw, lh));
              y += lh + Math.round(12 * SCALE);
              logoBottomY = y;
            }

            const pushCentered = (text, sizePx, bold, gapAfter) => {
              const weight = bold ? '800 ' : '600 ';
              mctx.font = weight + sizePx + 'px ' + FONT;
              const lines = wrapLines(mctx, text, INNER);
              const lh = Math.round(sizePx * 1.32);
              for (const line of lines) {
                const cy = y + sizePx;
                ops.push((ctx) => {
                  ctx.font = weight + sizePx + 'px ' + FONT;
                  ctx.fillStyle = '#000000';
                  ctx.textAlign = 'center';
                  ctx.fillText(line, W / 2, cy, INNER);
                });
                y += lh;
              }
              y += Math.round((gapAfter || 0) * SCALE);
            };

            const pushLeft = (label, value, sizePx, boldVal) => {
              const valWeight = boldVal ? '800 ' : '600 ';
              mctx.font = valWeight + sizePx + 'px ' + FONT;
              const full = label ? label + ' ' + value : value;
              const lines = wrapLines(mctx, full, INNER);
              const lh = Math.round(sizePx * 1.35);
              for (let idx = 0; idx < lines.length; idx++) {
                const line = lines[idx];
                const cy = y + sizePx;
                ops.push((ctx) => {
                  ctx.fillStyle = '#000000';
                  ctx.textAlign = 'left';
                  if (idx === 0 && label) {
                    ctx.font = '800 ' + sizePx + 'px ' + FONT;
                    ctx.fillText(label, PAD, cy);
                    const lw = ctx.measureText(label + ' ').width;
                    ctx.font = valWeight + sizePx + 'px ' + FONT;
                    ctx.fillText(line.slice(label.length).trimStart(), PAD + lw, cy);
                  } else {
                    ctx.font = valWeight + sizePx + 'px ' + FONT;
                    ctx.fillText(line, PAD, cy);
                  }
                });
                y += lh;
              }
            };

            const pushDivider = () => {
              y += Math.round(6 * SCALE);
              const dy = y;
              ops.push((ctx) => {
                ctx.save();
                ctx.strokeStyle = '#000000';
                ctx.lineWidth = Math.max(2, Math.round(2.5 * SCALE));
                ctx.setLineDash([Math.round(8 * SCALE), Math.round(5 * SCALE)]);
                ctx.beginPath();
                ctx.moveTo(PAD, dy);
                ctx.lineTo(W - PAD, dy);
                ctx.stroke();
                ctx.restore();
              });
              y += Math.round(11 * SCALE);
            };

            const pushRow = (leftText, rightText, sizePx, bold, color) => {
              const weight = bold ? '800 ' : '600 ';
              const cy = y + sizePx;
              ops.push((ctx) => {
                ctx.font = weight + sizePx + 'px ' + FONT;
                ctx.fillStyle = color || '#000000';
                ctx.textAlign = 'left';
                ctx.fillText(leftText, PAD, cy);
                ctx.textAlign = 'right';
                ctx.fillText(rightText, W - PAD, cy);
              });
              y += Math.round(sizePx * 1.42);
            };

            pushCentered(DATA.companyName, fs(25), true, 2);
            pushCentered('R.I.F.: ' + DATA.companyRif, fs(21), true, 2);
            if (DATA.companyAddress) pushCentered(DATA.companyAddress, fs(19), false, 2);
            if (DATA.companyPhone) pushCentered('TELF: ' + DATA.companyPhone, fs(19), false, 2);

            pushDivider();
            pushLeft('RECIBO N°:', DATA.invNum, fs(22), true);
            pushLeft('FECHA:', DATA.dateStr, fs(20), false);

            pushDivider();
            pushLeft('CLIENTE:', DATA.customerName, fs(20), false);
            pushLeft('RIF / C.I.:', DATA.customerRif, fs(20), false);
            if (DATA.customerAddress) pushLeft('DIRECCIÓN:', DATA.customerAddress, fs(19), false);
            if (DATA.customerPhone) pushLeft('TELF:', DATA.customerPhone, fs(19), false);

            pushDivider();
            pushRow('CANT x PRECIO / DESCRIPCIÓN', 'MONTO', fs(19), true);
            pushDivider();

            for (const item of DATA.items) {
              mctx.font = '800 ' + fs(21) + 'px ' + FONT;
              const rightW = mctx.measureText(item.total).width + Math.round(14 * SCALE);
              const titleLines = wrapLines(mctx, item.title, INNER - rightW);
              const lh = Math.round(fs(21) * 1.3);
              for (let idx = 0; idx < titleLines.length; idx++) {
                const line = titleLines[idx];
                const cy = y + fs(21);
                ops.push((ctx) => {
                  ctx.font = '800 ' + fs(21) + 'px ' + FONT;
                  ctx.fillStyle = '#000000';
                  ctx.textAlign = 'left';
                  ctx.fillText(line, PAD, cy);
                  if (idx === 0) {
                    ctx.textAlign = 'right';
                    ctx.fillText(item.total, W - PAD, cy);
                  }
                });
                y += lh;
              }
              const detailCy = y + fs(19);
              ops.push((ctx) => {
                ctx.font = '600 ' + fs(19) + 'px ' + FONT;
                ctx.fillStyle = '#000000';
                ctx.textAlign = 'left';
                ctx.fillText(item.detail, PAD, detailCy);
              });
              y += Math.round(fs(19) * 1.45);
            }

            pushDivider();
            if (DATA.exemptStr) pushRow('Monto Exento:', DATA.exemptStr, fs(20), false);
            pushRow('Subtotal:', DATA.subtotalStr, fs(20), false);
            if (DATA.taxStr) pushRow('I.V.A. (16%):', DATA.taxStr, fs(20), false);
            if (DATA.igtfStr) pushRow('I.G.T.F. (3%):', DATA.igtfStr, fs(20), false);

            pushDivider();
            pushRow('TOTAL A PAGAR:', DATA.totalStr, fs(26), true);
            y += Math.round(4 * SCALE);
            pushRow('TOTAL EN BOLÍVARES:', DATA.totalBsStr, fs(21), true);

            const rateCy = y + fs(19);
            ops.push((ctx) => {
              ctx.font = '600 ' + fs(19) + 'px ' + FONT;
              ctx.fillStyle = '#000000';
              ctx.textAlign = 'right';
              ctx.fillText(DATA.rateStr, W - PAD, rateCy);
            });
            y += Math.round(fs(19) * 1.5);

            pushDivider();
            pushCentered('¡Gracias por su compra!', fs(20), true, 10);

            const canvas = document.getElementById('ticket-canvas');
            canvas.width = W;
            canvas.height = y + Math.round(14 * SCALE);
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            for (const op of ops) op(ctx);

            // Binarizar a negro puro (#000) el área de texto para que la impresora térmica 203-DPI no atenúe trazos finos
            try {
              const textH = canvas.height - logoBottomY;
              if (textH > 0) {
                const imgData = ctx.getImageData(0, logoBottomY, canvas.width, textH);
                const d = imgData.data;
                for (let i = 0; i < d.length; i += 4) {
                  const luma = (d[i] + d[i + 1] + d[i + 2]) / 3;
                  const v = luma < 205 ? 0 : 255;
                  d[i] = v;
                  d[i + 1] = v;
                  d[i + 2] = v;
                  d[i + 3] = 255;
                }
                ctx.putImageData(imgData, 0, logoBottomY);
              }
            } catch (e) {}

            // Si el navegador permite exportar a PNG (sin bloqueo CORS), mostramos <img> nítido; si no, imprimimos el <canvas> directo
            try {
              const dataUrl = canvas.toDataURL('image/png');
              const imgEl = document.getElementById('ticket-img');
              imgEl.src = dataUrl;
              imgEl.style.display = 'block';
              canvas.style.display = 'none';
            } catch (e) {}

            setTimeout(() => window.print(), 250);
          }

          window.onload = function() {
            if (!DATA.logoUrl) {
              drawTicket(null);
              return;
            }
            const img = new Image();
            if (!DATA.logoUrl.startsWith('data:')) {
              img.crossOrigin = 'anonymous';
            }
            let done = false;
            const finish = (loadedImg) => {
              if (done) return;
              done = true;
              drawTicket(loadedImg);
            };
            img.onload = () => finish(img);
            img.onerror = () => {
              // Reintentar sin crossOrigin para poder dibujarlo aunque sea directo en <canvas>
              const fallback = new Image();
              fallback.onload = () => finish(fallback);
              fallback.onerror = () => finish(null);
              fallback.src = DATA.logoUrl;
            };
            setTimeout(() => finish(null), 2000);
            img.src = DATA.logoUrl;
          };
        </script>
      </body>
    </html>
  `);
  win.document.close();
}

/**
 * Genera e imprime/visualiza la Factura Digital SENIAT Venezuela (Tamaño Carta / Forma Libre Digital)
 * con el Logo de la Empresa y todos los requisitos de ley exigidos en Venezuela.
 */
export function printDigitalInvoiceVenezuela(sale: PrintableSaleData, tenant: any) {
  const win = window.open('', '_blank');
  if (!win) {
    window.open(`${api.defaults.baseURL}/sales/${sale.id}/invoice`, '_blank');
    return;
  }

  const brandColor = tenant?.primary_color || '#1e3a8a';
  const companyName = (tenant?.name || 'EMPRESA S.A.').toUpperCase();
  const companyRif = (tenant?.tax_id || 'J-00000000-0').toUpperCase();
  const companyAddress = tenant?.address || 'Domicilio Fiscal en Venezuela';
  const companyPhone = tenant?.phone || 'N/A';
  const companyEmail = tenant?.email || '';

  const invNum = sale.invoiceNumber || String(sale.id).padStart(8, '0');
  const ctrlNum = sale.controlNumber || `00-${String(sale.id).padStart(8, '0')}`;
  const dateStr = sale.createdAt ? new Date(sale.createdAt).toLocaleString('es-VE') : new Date().toLocaleString('es-VE');
  const rate = Number(sale.exchangeRate || 1);
  const isVes = sale.currency === 'LOCAL' || sale.currency === 'VES';
  const mult = isVes ? rate : 1;
  const sym = isVes ? 'Bs.' : '$';

  const paymentLabels: Record<string, string> = {
    cash: 'EFECTIVO DIVISAS / CAJA',
    efectivo_bs: 'EFECTIVO BOLÍVARES',
    card: 'PUNTO DE VENTA / TARJETA',
    punto_venta: 'PUNTO DE VENTA (TDD / TDC)',
    pago_movil: 'PAGO MÓVIL INTERBANCARIO',
    transfer: 'TRANSFERENCIA BANCARIA',
    zelle: 'ZELLE / DIVISAS ELECTRÓNICAS',
    credit: 'CRÉDITO COMERCIAL',
  };

  const logoHtml = tenant?.logo_url
    ? `<img src="${tenant.logo_url}" alt="Logo Empresa" style="max-height:78px;max-width:190px;object-fit:contain;margin-bottom:6px;" />`
    : `<div style="font-size:24px;font-weight:900;color:${brandColor};margin-bottom:4px;">${companyName}</div>`;

  const rowsHtml = sale.items.map((item, idx) => {
    const discFactor = 1 - Number(item.discount || 0) / 100;
    const unitVal = item.unitPrice * discFactor * mult;
    const lineTotal = item.quantity * unitVal;
    const taxLabel = item.taxExempt ? 'EXENTO (E)' : '16% (G)';
    const tierBadge = item.priceTier ? `Precio ${item.priceTier}` : 'Precio 1';
    return `
      <tr>
        <td style="padding:9px 8px;border-bottom:1px solid #e2e8f0;text-align:center;">${idx + 1}</td>
        <td style="padding:9px 8px;border-bottom:1px solid #e2e8f0;font-family:monospace;">${item.sku || `ITEM-${idx + 1}`}</td>
        <td style="padding:9px 8px;border-bottom:1px solid #e2e8f0;">
          <strong>${item.name}</strong>
          <span style="font-size:10px;color:#64748b;margin-left:6px;">(${tierBadge})</span>
        </td>
        <td style="padding:9px 8px;border-bottom:1px solid #e2e8f0;text-align:center;">${item.quantity}</td>
        <td style="padding:9px 8px;border-bottom:1px solid #e2e8f0;text-align:right;">${sym}${unitVal.toFixed(2)}</td>
        <td style="padding:9px 8px;border-bottom:1px solid #e2e8f0;text-align:center;">${item.discount ? `${item.discount}%` : '0%'}</td>
        <td style="padding:9px 8px;border-bottom:1px solid #e2e8f0;text-align:center;font-size:11px;font-weight:700;">${taxLabel}</td>
        <td style="padding:9px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;">${sym}${lineTotal.toFixed(2)}</td>
      </tr>
    `;
  }).join('');

  const subtotalDisp = sale.subtotalUsd * mult;
  const exemptDisp = (sale.exemptUsd || 0) * mult;
  const taxDisp = sale.taxUsd * mult;
  const igtfDisp = sale.igtfUsd * mult;
  const totalDisp = sale.totalUsd * mult;
  const totalBs = sale.totalUsd * rate;

  win.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Factura Digital SENIAT #${invNum}</title>
        <style>
          body { font-family: 'Inter', 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 28px 36px; font-size: 12px; }
          .top-bar { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid ${brandColor}; padding-bottom: 16px; margin-bottom: 18px; }
          .fiscal-box { border: 2px solid ${brandColor}; border-radius: 10px; padding: 12px 16px; min-width: 250px; background: #f8fafc; }
          .client-box { border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px 16px; background: #f8fafc; margin-bottom: 18px; }
          .client-grid { display: grid; grid-template-columns: 1.4fr 1fr; gap: 8px 16px; }
          table.items { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          table.items th { background: ${brandColor}; color: #fff; padding: 9px 8px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.3px; }
          .totals-wrap { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; margin-top: 10px; }
          .bcv-box { flex: 1; border: 1px dashed #64748b; border-radius: 10px; padding: 12px; background: #f1f5f9; font-size: 11px; }
          .totals-table { width: 320px; border-collapse: collapse; }
          .totals-table td { padding: 6px 10px; border-bottom: 1px solid #e2e8f0; }
          .totals-table tr.grand-total td { background: ${brandColor}; color: #fff; font-weight: 900; font-size: 14px; border: none; }
          .no-print { margin-bottom: 14px; display: flex; gap: 10px; }
          @media print { .no-print { display: none; } body { margin: 12px 18px; } }
        </style>
      </head>
      <body>
        <div class="no-print">
          <button onclick="window.print()" style="background:${brandColor};color:#fff;border:none;padding:8px 16px;border-radius:6px;font-weight:700;cursor:pointer;">
            🖨️ Imprimir / Guardar Factura Digital PDF
          </button>
          <a href="${api.defaults.baseURL}/sales/${sale.id}/invoice" target="_blank" style="text-decoration:none;background:#e2e8f0;color:#0f172a;padding:8px 14px;border-radius:6px;font-weight:700;">
            📄 Ver PDF Oficial del Servidor
          </a>
        </div>

        <div class="top-bar">
          <div>
            ${logoHtml}
            <div style="font-size:15px;font-weight:900;color:${brandColor};">${companyName}</div>
            <div style="font-weight:800;font-size:12px;">R.I.F.: ${companyRif}</div>
            <div style="color:#334155;max-width:420px;"><strong>Domicilio Fiscal:</strong> ${companyAddress}</div>
            <div style="color:#334155;"><strong>Teléfono:</strong> ${companyPhone} ${companyEmail ? `| <strong>Email:</strong> ${companyEmail}` : ''}</div>
          </div>
          <div class="fiscal-box">
            <div style="font-size:14px;font-weight:900;color:${brandColor};text-align:center;border-bottom:1px solid #cbd5e1;padding-bottom:6px;margin-bottom:8px;">
              FACTURA FISCAL / DIGITAL
            </div>
            <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
              <strong>N° DE FACTURA:</strong>
              <span style="color:#dc2626;font-weight:900;font-size:14px;">${invNum}</span>
            </div>
            <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
              <strong>N° DE CONTROL:</strong>
              <span style="font-weight:900;font-family:monospace;font-size:13px;">${ctrlNum}</span>
            </div>
            <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
              <strong>Fecha y Hora:</strong>
              <span>${dateStr}</span>
            </div>
            <div style="display:flex;justify-content:space-between;">
              <strong>Condición / Pago:</strong>
              <span>${paymentLabels[sale.paymentMethod] || sale.paymentMethod.toUpperCase()}</span>
            </div>
          </div>
        </div>

        <div class="client-box">
          <div style="font-weight:800;color:${brandColor};font-size:11px;text-transform:uppercase;margin-bottom:6px;border-bottom:1px solid #e2e8f0;padding-bottom:4px;">
            Datos Fiscales del Adquiriente / Receptor (SENIAT)
          </div>
          <div class="client-grid">
            <div><strong>Nombre o Razón Social:</strong> ${(sale.customer?.name || 'CONSUMIDOR FINAL').toUpperCase()}</div>
            <div><strong>R.I.F. / Cédula de Identidad:</strong> ${(sale.customer?.tax_id || 'V-00000000-0').toUpperCase()}</div>
            <div><strong>Domicilio Fiscal / Dirección:</strong> ${sale.customer?.address || 'Ciudad - Venezuela'}</div>
            <div><strong>Teléfono:</strong> ${sale.customer?.phone || 'N/A'}</div>
          </div>
        </div>

        <table class="items">
          <thead>
            <tr>
              <th style="width:4%;">#</th>
              <th style="width:13%;text-align:left;">Código / SKU</th>
              <th style="text-align:left;">Descripción del Producto o Servicio</th>
              <th style="width:8%;">Cant.</th>
              <th style="width:13%;text-align:right;">Precio Unit.</th>
              <th style="width:8%;">Desc.</th>
              <th style="width:11%;">Alícuota</th>
              <th style="width:14%;text-align:right;">Total Renglón</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>

        <div class="totals-wrap">
          <div class="bcv-box">
            <div style="font-weight:800;color:#0f172a;margin-bottom:6px;">INFORMACIÓN BIMONETARIA Y FISCAL (SENIAT / BCV)</div>
            <div>• <strong>Tasa de Cambio Oficial BCV aplicada:</strong> Bs. ${rate.toFixed(4)} por 1,00 USD.</div>
            <div>• <strong>Base Imponible Equivalente en Bs.:</strong> Bs. ${(sale.subtotalUsd * rate).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <div>• <strong>Impuesto I.V.A. (16%) Equivalente en Bs.:</strong> Bs. ${(sale.taxUsd * rate).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            ${sale.igtfUsd > 0 ? `<div>• <strong>I.G.T.F. (3% Pagos en Divisas) Equivalente en Bs.:</strong> Bs. ${(sale.igtfUsd * rate).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>` : ''}
            <div style="margin-top:6px;font-size:13px;font-weight:900;color:${brandColor};">
              TOTAL EQUIVALENTE EN BOLÍVARES: Bs. ${totalBs.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div style="margin-top:8px;font-size:10px;color:#475569;">
              Documento emitido conforme a las Providencias Administrativas del SENIAT N° SNAT/2011/00071 y SNAT/2014/0032 (Facturación Digital y/o Impresión Térmica Autorizada).
            </div>
          </div>

          <table class="totals-table">
            ${exemptDisp > 0 ? `<tr><td>Monto Exento o Exonerado (E):</td><td style="text-align:right;font-weight:700;">${sym}${exemptDisp.toFixed(2)}</td></tr>` : ''}
            <tr>
              <td>Base Imponible Alícuota General (G 16%):</td>
              <td style="text-align:right;font-weight:700;">${sym}${subtotalDisp.toFixed(2)}</td>
            </tr>
            <tr>
              <td>Impuesto al Valor Agregado I.V.A. (16%):</td>
              <td style="text-align:right;font-weight:700;">${sym}${taxDisp.toFixed(2)}</td>
            </tr>
            ${igtfDisp > 0.001 ? `
              <tr>
                <td style="color:#b45309;font-weight:700;">I.G.T.F. (3% Pagos en Divisas):</td>
                <td style="text-align:right;color:#b45309;font-weight:700;">${sym}${igtfDisp.toFixed(2)}</td>
              </tr>
            ` : ''}
            <tr class="grand-total">
              <td>TOTAL A PAGAR (${isVes ? 'VES' : 'USD'}):</td>
              <td style="text-align:right;">${sym}${totalDisp.toFixed(2)}</td>
            </tr>
            <tr>
              <td style="font-weight:800;color:#1e293b;">Equivalente en Bolívares (BCV):</td>
              <td style="text-align:right;font-weight:900;color:#1e293b;">Bs. ${totalBs.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            </tr>
          </table>
        </div>
      </body>
    </html>
  `);
  win.document.close();
}

/**
 * Ejecuta la emisión según el modo seleccionado:
 * - 'ambos': Impresión Térmica + Factura Digital SENIAT en paralelo
 * - 'termica': Solo Ticket Térmico (80mm / 58mm)
 * - 'digital': Solo Factura Digital SENIAT
 */
export function executeFiscalEmission(
  mode: EmissionMode,
  sale: PrintableSaleData,
  tenant: any,
  thermalWidthMm: 80 | 58 = 80
) {
  if (mode === 'termica') {
    printThermalTicketVenezuela(sale, tenant, thermalWidthMm);
  } else if (mode === 'digital') {
    printDigitalInvoiceVenezuela(sale, tenant);
  } else {
    // Ambos en paralelo (Impresora Térmica + Factura Digital SENIAT)
    printDigitalInvoiceVenezuela(sale, tenant);
    setTimeout(() => {
      printThermalTicketVenezuela(sale, tenant, thermalWidthMm);
    }, 300);
  }
}

/**
 * Construye localmente o consulta al backend el JSON estándar SENIAT Venezuela
 * listo para ser enviado vía API REST a la empresa proveedora de Facturación Digital.
 */
export async function fetchSaleDigitalInvoiceJson(sale: PrintableSaleData, tenant: any): Promise<any> {
  try {
    const res = await api.get(`/sales/${sale.id}/digital-invoice-json`);
    return res.data;
  } catch {
    // Fallback local en caso de modo contingencia u offline
    const rate = Number(sale.exchangeRate || 1);
    return {
      version_esquema: 'SENIAT-VE-1.0',
      normativa_legal: 'Providencias Administrativas SENIAT SNAT/2014/0032 y SNAT/2011/00071',
      documento: {
        tipo_documento: '01',
        nombre_tipo_documento: 'FACTURA',
        id_interno_erp: sale.id,
        numero_factura: sale.invoiceNumber,
        numero_control: sale.controlNumber,
        serie: 'A',
        fecha_hora_iso: sale.createdAt || new Date().toISOString(),
        condicion_pago: sale.paymentMethod === 'credit' ? 'CREDITO' : 'CONTADO',
        metodo_pago: sale.paymentMethod.toUpperCase(),
        moneda_operacion: sale.currency === 'LOCAL' ? 'VES' : sale.currency,
        tasa_cambio_bcv: rate,
      },
      emisor: {
        razon_social: tenant?.name || 'EMPRESA EMISORA S.A.',
        rif: (tenant?.tax_id || 'J-00000000-0').toUpperCase(),
        domicilio_fiscal: tenant?.address || 'Venezuela',
        telefono: tenant?.phone || '',
      },
      adquiriente: {
        razon_social: (sale.customer?.name || 'CONSUMIDOR FINAL').toUpperCase(),
        rif_ci: (sale.customer?.tax_id || 'V-00000000-0').toUpperCase(),
        domicilio_fiscal: sale.customer?.address || 'Venezuela',
        telefono: sale.customer?.phone || '',
      },
      items: sale.items.map((it, idx) => ({
        numero_linea: idx + 1,
        codigo_sku: it.sku || `ITEM-${idx + 1}`,
        descripcion: it.name,
        cantidad: it.quantity,
        indicador_fiscal: it.taxExempt ? 'E' : 'G',
        alicuota_iva_porcentaje: it.taxExempt ? 0 : 16,
        precio_unitario_usd: Number(it.unitPrice.toFixed(4)),
        subtotal_usd: Number((it.quantity * it.unitPrice * (1 - (it.discount || 0) / 100)).toFixed(4)),
        precio_unitario_ves: Number((it.unitPrice * rate).toFixed(2)),
        subtotal_ves: Number((it.quantity * it.unitPrice * (1 - (it.discount || 0) / 100) * rate).toFixed(2)),
      })),
      totales: {
        moneda_base: 'USD',
        tasa_bcv: rate,
        divisas_usd: {
          base_imponible_general_16: Number(sale.subtotalUsd.toFixed(2)),
          monto_iva_16: Number(sale.taxUsd.toFixed(2)),
          monto_igtf_3: Number(sale.igtfUsd.toFixed(2)),
          total_a_pagar: Number(sale.totalUsd.toFixed(2)),
        },
        bolivares_ves: {
          base_imponible_general_16: Number((sale.subtotalUsd * rate).toFixed(2)),
          monto_iva_16: Number((sale.taxUsd * rate).toFixed(2)),
          monto_igtf_3: Number((sale.igtfUsd * rate).toFixed(2)),
          total_a_pagar: Number((sale.totalUsd * rate).toFixed(2)),
        },
      },
    };
  }
}

/**
 * Consume el endpoint del backend que envía el JSON vía API REST a la empresa proveedora
 * de Facturación Digital autorizada por el SENIAT.
 */
export async function sendSaleToDigitalProviderApi(saleId: number | string): Promise<any> {
  const res = await api.post(`/sales/${saleId}/send-digital-invoice`);
  return res.data;
}


