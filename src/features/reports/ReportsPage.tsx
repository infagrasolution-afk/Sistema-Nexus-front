import { useState } from 'react';
import { 
  Box, Typography, Grid, Paper, Card, CardContent, 
  List, ListItem, ListItemButton, ListItemIcon, ListItemText,
  Breadcrumbs, Link, Dialog, DialogTitle, DialogContent, DialogActions,
  Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  TextField, InputAdornment, Divider, CircularProgress, Chip, IconButton,
  ToggleButton, ToggleButtonGroup
} from '@mui/material';
import { 
  Description, 
  PointOfSale, Inventory, ShoppingCart, AccountBalance,
  Search as SearchIcon,
  Download as DownloadIcon,
  Print as PrintIcon,
  Close as CloseIcon,
  Warning as WarningIcon,
  Security as SecurityIcon,
  AccountBalanceWallet as TreasuryIcon,
  Badge as PayrollIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAppStore } from '../../store/useAppStore';
import api from '../../api/axiosConfig';
import { formatMovementModule, formatMovementOperation } from '../../utils/movementLabels';

const REPORT_CATEGORIES = [
  { 
    id: 'sales', 
    title: 'Reportes de Ventas', 
    icon: <PointOfSale />, 
    color: '#10b981',
    reports: [
      { id: 'daily_sales', title: 'Ventas del Día', description: 'Resumen de todas las ventas realizadas hoy.' },
      { id: 'sales_by_item', title: 'Ventas por Producto', description: 'Análisis de cuáles son tus productos más vendidos.' },
      { id: 'sales_by_customer', title: 'Ventas por Cliente (Ranking)', description: 'Ranking de facturación acumulada y transacciones por cada cliente.' },
      { id: 'sales_by_payment_method', title: 'Ventas por Método de Pago', description: 'Desglose de ingresos por Efectivo, Tarjeta, Transferencia, Pago Móvil, Crédito y Divisas.' },
      { id: 'z_report', title: 'Corte Z / Arqueo', description: 'Reporte fiscal de cierre de caja.' },
      { id: 'user_performance', title: 'Rendimiento de Cajeros', description: 'Ventas totales segmentadas por cada usuario.' },
    ]
  },
  { 
    id: 'inventory', 
    title: 'Reportes de Inventario', 
    icon: <Inventory />, 
    color: '#3b82f6',
    reports: [
      { id: 'stock_levels', title: 'Niveles de Stock', description: 'Existencias actuales en todos los almacenes.' },
      { id: 'low_stock', title: 'Alertas de Stock Bajo', description: 'Productos que necesitan reposición urgente.' },
      { id: 'movements', title: 'Historial de Movimientos', description: 'Kardex detallado de entradas y salidas.' },
      { id: 'inventory_valuation', title: 'Valuación de Inventario', description: 'Valor total de tu mercancía a costo promedio.' },
      { id: 'product_profitability', title: 'Rentabilidad y Márgenes por Producto', description: 'Costo vs Precio de venta, utilidad unitaria y margen % por SKU.' },
      { id: 'warehouse_stock_locations', title: 'Stock y Ubicaciones en Almacén', description: 'Existencia actual junto con almacén, pasillo, estante y ubicación detallada.' },
    ]
  },
  { 
    id: 'accounting', 
    title: 'Reportes Contables', 
    icon: <AccountBalance />, 
    color: '#f59e0b',
    reports: [
      { id: 'p_and_l', title: 'Estado de Resultados (P&L)', description: 'Ingresos vs Gastos para ver tu utilidad.' },
      { id: 'balance_sheet', title: 'Balance General', description: 'Activos, Pasivos y Patrimonio de la empresa.' },
      { id: 'trial_balance', title: 'Balance de Comprobación', description: 'Comprobación de saldos deudores y acreedores por cuenta contable.' },
      { id: 'ledger', title: 'Libro Mayor', description: 'Detalle de movimientos por cuenta contable.' },
      { id: 'tax_report', title: 'Reporte de Impuestos (IVA)', description: 'Resumen de impuestos para declaraciones.' },
    ]
  },
  { 
    id: 'purchases', 
    title: 'Reportes de Compras', 
    icon: <ShoppingCart />, 
    color: '#8b5cf6',
    reports: [
      { id: 'purchase_history', title: 'Historial de Compras', description: 'Todas las facturas de proveedores procesadas.' },
      { id: 'supplier_stats', title: 'Estadísticas de Proveedores', description: 'Análisis de costos y tiempos de entrega.' },
    ]
  },
  { 
    id: 'seniat', 
    title: 'Obligaciones SENIAT', 
    icon: <Description />, 
    color: '#dc2626',
    reports: [
      { id: 'seniat_sales_book', title: 'Libro de Ventas Fiscal', description: 'Exportar Libro de Ventas mensual con formato oficial exigido por el SENIAT Venezuela.' },
      { id: 'seniat_purchase_book', title: 'Libro de Compras Fiscal', description: 'Exportar Libro de Compras mensual con formato oficial exigido por el SENIAT Venezuela.' },
      { id: 'seniat_txt_withholding', title: 'Archivo TXT Retenciones IVA', description: 'Generar y descargar archivo TXT oficial para la declaración en el portal del SENIAT.' },
    ]
  },
  {
    id: 'audit_movements',
    title: 'Bitácora Universal y Seguridad (IP)',
    icon: <SecurityIcon />,
    color: '#0f172a',
    reports: [
      { id: 'all_system_movements', title: 'Todos los Movimientos del Sistema (Universal)', description: 'Historial completo en tiempo real de todas las operaciones (Ventas, Inventario, Compras, Tesorería, Contabilidad y Caja) con Usuario e IP.' },
      { id: 'forensic_ip_audit', title: 'Auditoría Forense de Seguridad (Usuarios e IP)', description: 'Registro inmutable de inicios de sesión, creaciones, ediciones y anulaciones con Dirección IP real, Dispositivo/Navegador y Endpoint.' },
    ]
  },
  {
    id: 'treasury',
    title: 'Tesorería, Bancos y CxC/CxP',
    icon: <TreasuryIcon />,
    color: '#0891b2',
    reports: [
      { id: 'ar_aging', title: 'Cuentas por Cobrar y Antigüedad (CxC)', description: 'Saldos pendientes por cobrar a clientes, abonos y vencimientos.' },
      { id: 'ap_aging', title: 'Cuentas por Pagar a Proveedores (CxP)', description: 'Obligaciones pendientes con proveedores y fechas de vencimiento.' },
      { id: 'cash_flow_banks', title: 'Disponibilidad en Cuentas Bancarias', description: 'Saldos actuales en Bolívares (VES) y Divisas (USD) por banco.' },
      { id: 'cash_sessions_report', title: 'Cierres y Sesiones de Caja', description: 'Historial de aperturas, ventas acumuladas y cierres de caja.' },
    ]
  },
  {
    id: 'payroll',
    title: 'Nómina y RRHH (LOTTT)',
    icon: <PayrollIcon />,
    color: '#db2777',
    reports: [
      { id: 'payroll_summary', title: 'Resumen de Nómina y Retenciones de Ley', description: 'Totales devengados, deducciones (IVSS, RPE, FAOV) y neto pagado por período.' },
    ]
  }
];

export default function ReportsPage() {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [currentReport, setCurrentReport] = useState<{ id: string, title: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [movementModuleFilter, setMovementModuleFilter] = useState<string>('ALL');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [reportCurrency, setReportCurrency] = useState<'USD' | 'VES'>('USD');
  const [exchangeRate, setExchangeRate] = useState<number>(36.5);
  const [rateInput, setRateInput] = useState<string>('36.5');

  useQuery({
    queryKey: ['reports-exchange-rate'],
    queryFn: async () => {
      try {
        const res = await api.get('/inventory/exchange-rate');
        if (res.data?.rate) {
          const r = Number(res.data.rate);
          setExchangeRate(r);
          setRateInput(String(r));
        }
        return res.data;
      } catch {
        return null;
      }
    },
  });

  const isVes = reportCurrency === 'VES';
  const currSymbol = isVes ? 'Bs.' : '$';
  const toActiveCurrency = (usdAmount: number) => Number(usdAmount || 0) * (isVes ? exchangeRate : 1);
  const fmtMoney = (usdAmount: number) => {
    const val = toActiveCurrency(usdAmount);
    return isVes
      ? `Bs. ${val.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };
  const csvNum = (usdAmount: number) => toActiveCurrency(usdAmount).toFixed(2);

  const matchesDateRange = (dateStr?: string) => {
    if (!startDate && !endDate) return true;
    if (!dateStr) return false;
    const itemDate = new Date(dateStr);
    if (Number.isNaN(itemDate.getTime())) return true;
    if (startDate) {
      const from = new Date(`${startDate}T00:00:00`);
      if (itemDate < from) return false;
    }
    if (endDate) {
      const to = new Date(`${endDate}T23:59:59.999`);
      if (itemDate > to) return false;
    }
    return true;
  };

  const applyQuickDatePreset = (preset: 'today' | 'week' | 'month' | 'clear') => {
    const now = new Date();
    const fmt = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };
    if (preset === 'clear') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'today') {
      const today = fmt(now);
      setStartDate(today);
      setEndDate(today);
    } else if (preset === 'week') {
      const from = new Date(now);
      from.setDate(now.getDate() - 6);
      setStartDate(fmt(from));
      setEndDate(fmt(now));
    } else if (preset === 'month') {
      const from = new Date(now.getFullYear(), now.getMonth(), 1);
      setStartDate(fmt(from));
      setEndDate(fmt(now));
    }
  };

  // Extract user modules to dynamically hide categories
  const { user } = useAppStore();
  const userModulesStr = user?.modules || 'sales,inventory,purchases,accounting,seniat';

  const allowedCategories = REPORT_CATEGORIES.filter(cat => {
    if (user?.is_superuser || cat.id === 'audit_movements' || cat.id === 'seniat' || cat.id === 'treasury' || cat.id === 'payroll') return true;
    return userModulesStr.includes(cat.id);
  });

  const categoryData = allowedCategories.find(c => c.id === selectedCategory);

  // Queries to fetch real live data
  const { data: products = [], isLoading: isLoadingProducts } = useQuery({
    queryKey: ['reports-products'],
    queryFn: async () => (await api.get('/inventory/products')).data,
    enabled: viewerOpen
  });

  const { data: movements = [], isLoading: isLoadingMovements } = useQuery({
    queryKey: ['reports-movements'],
    queryFn: async () => (await api.get('/movements/?limit=500')).data,
    enabled: viewerOpen && (currentReport?.id === 'movements' || currentReport?.id === 'all_system_movements'),
    refetchInterval: 10000,
  });

  const { data: forensicLogs = [], isLoading: isLoadingForensic } = useQuery({
    queryKey: ['reports-forensic-audit'],
    queryFn: async () => (await api.get('/movements/security-audit?limit=300')).data,
    enabled: viewerOpen && currentReport?.id === 'forensic_ip_audit',
    refetchInterval: 10000,
  });

  const { data: sales = [], isLoading: isLoadingSales } = useQuery({
    queryKey: ['reports-sales'],
    queryFn: async () => (await api.get('/sales/')).data,
    enabled: viewerOpen && (selectedCategory === 'sales' || currentReport?.id?.includes('sales') || currentReport?.id?.includes('z_report'))
  });

  const { data: purchases = [], isLoading: isLoadingPurchases } = useQuery({
    queryKey: ['reports-purchases'],
    queryFn: async () => (await api.get('/purchases/')).data,
    enabled: viewerOpen && (selectedCategory === 'purchases' || currentReport?.id?.includes('purchase'))
  });

  const { data: accounts = [], isLoading: isLoadingAccounts } = useQuery({
    queryKey: ['reports-accounts'],
    queryFn: async () => (await api.get('/accounting/accounts')).data,
    enabled: viewerOpen && selectedCategory === 'accounting'
  });

  const { data: pnlData, isLoading: isLoadingPnl } = useQuery({
    queryKey: ['reports-pnl'],
    queryFn: async () => (await api.get('/accounting/pnl')).data,
    enabled: viewerOpen && currentReport?.id === 'p_and_l'
  });

  const { data: arList = [], isLoading: isLoadingAr } = useQuery({
    queryKey: ['reports-ar'],
    queryFn: async () => (await api.get('/treasury/ar')).data,
    enabled: viewerOpen && currentReport?.id === 'ar_aging',
  });

  const { data: apList = [], isLoading: isLoadingAp } = useQuery({
    queryKey: ['reports-ap'],
    queryFn: async () => (await api.get('/treasury/ap')).data,
    enabled: viewerOpen && currentReport?.id === 'ap_aging',
  });

  const { data: bankAccounts = [], isLoading: isLoadingBanks } = useQuery({
    queryKey: ['reports-banks'],
    queryFn: async () => (await api.get('/treasury/bank-accounts')).data,
    enabled: viewerOpen && currentReport?.id === 'cash_flow_banks',
  });

  const { data: payrollPeriods = [], isLoading: isLoadingPayroll } = useQuery({
    queryKey: ['reports-payroll-periods'],
    queryFn: async () => (await api.get('/payroll/periods')).data,
    enabled: viewerOpen && currentReport?.id === 'payroll_summary',
  });

  const { data: cashSessions = [], isLoading: isLoadingCashSessions } = useQuery({
    queryKey: ['reports-cash-sessions'],
    queryFn: async () => (await api.get('/cash/sessions')).data,
    enabled: viewerOpen && currentReport?.id === 'cash_sessions_report',
  });

  const handleOpenReport = (reportId: string, title: string) => {
    setCurrentReport({ id: reportId, title });
    setSearchQuery('');
    setStartDate('');
    setEndDate('');
    setViewerOpen(true);
  };

  const handleCloseViewer = () => {
    setViewerOpen(false);
    setCurrentReport(null);
  };

  const buildReportExportData = (): { columns: string[]; rows: (string | number)[][]; summary?: { label: string; value: string }[] } => {
    const id = currentReport?.id || '';
    const q = searchQuery.toLowerCase();

    if (id === 'stock_levels') {
      const filtered = products.filter((p: any) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q));
      return {
        columns: ['SKU', 'Producto', 'Stock Mínimo', 'Existencia Actual', 'Unidad'],
        rows: filtered.map((p: any) => [p.sku, p.name, p.min_stock, p.stock, p.unit_of_measure]),
      };
    }

    if (id === 'low_stock') {
      const filtered = products.filter((p: any) => p.stock <= p.min_stock && (p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)));
      return {
        columns: ['SKU', 'Producto', 'Stock Mínimo', 'Existencia Actual', 'Déficit'],
        rows: filtered.map((p: any) => [p.sku, p.name, p.min_stock, p.stock, Math.max(0, Number(p.min_stock) - Number(p.stock))]),
      };
    }

    if (id === 'inventory_valuation') {
      const filtered = products.filter((p: any) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q));
      const totalVal = filtered.reduce((acc: number, p: any) => acc + Number(p.cost || 0) * Number(p.stock || 0), 0);
      return {
        columns: ['SKU', 'Producto', `Costo Promedio (${currSymbol})`, 'Stock', `Valor Inventario (${currSymbol})`],
        rows: filtered.map((p: any) => [p.sku, p.name, csvNum(p.cost), p.stock, csvNum(Number(p.cost || 0) * Number(p.stock || 0))]),
        summary: [{ label: 'Valor Total Inventario', value: fmtMoney(totalVal) }],
      };
    }

    if (id === 'product_profitability') {
      const filtered = products.filter((p: any) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q));
      return {
        columns: ['SKU', 'Producto', `Costo (${currSymbol})`, `Precio Venta (${currSymbol})`, `Utilidad (${currSymbol})`, 'Margen %'],
        rows: filtered.map((p: any) => {
          const cost = Number(p.cost || 0);
          const price = Number(p.price || 0);
          const profit = price - cost;
          const margin = price > 0 ? (profit / price) * 100 : 0;
          return [p.sku, p.name, csvNum(cost), csvNum(price), csvNum(profit), `${margin.toFixed(1)}%`];
        }),
      };
    }

    if (id === 'warehouse_stock_locations') {
      const filtered = products.filter((p: any) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q));
      return {
        columns: ['SKU', 'Producto', 'Almacén', 'Pasillo', 'Estante', 'Otro', 'Stock'],
        rows: filtered.map((p: any) => [
          p.sku,
          p.name,
          p.default_warehouse_name || 'Principal',
          p.location_aisle || '—',
          p.location_shelf || '—',
          p.location_other || '—',
          p.stock,
        ]),
      };
    }

    if (id === 'daily_sales') {
      const hasRange = Boolean(startDate || endDate);
      const todayStr = new Date().toDateString();
      const rows = sales
        .filter((s: any) => (hasRange ? matchesDateRange(s.created_at) : new Date(s.created_at).toDateString() === todayStr))
        .filter((s: any) => (s.customer?.name || 'Consumidor Final').toLowerCase().includes(q) || (s.fiscal_invoice_number || '').toLowerCase().includes(q));
      const total = rows.reduce((acc: number, s: any) => acc + Number(s.total || 0), 0);
      return {
        columns: ['Hora', 'Factura', 'Cliente', 'Método Pago', `Total (${currSymbol})`],
        rows: rows.map((s: any) => [new Date(s.created_at).toLocaleTimeString('es-VE'), s.fiscal_invoice_number || `FAC-${s.id}`, s.customer?.name || 'Consumidor Final', s.payment_method || 'cash', csvNum(s.total)]),
        summary: [{ label: 'Total Ventas', value: fmtMoney(total) }, { label: 'Transacciones', value: String(rows.length) }],
      };
    }

    if (id === 'sales_by_item') {
      const map: Record<string, { sku: string; name: string; qty: number; total: number }> = {};
      sales.filter((s: any) => matchesDateRange(s.created_at)).forEach((s: any) => {
        (s.details || []).forEach((d: any) => {
          const prod = products.find((p: any) => p.id === d.product_id);
          const key = String(d.product_id);
          if (!map[key]) map[key] = { sku: prod?.sku || `ID-${d.product_id}`, name: prod?.name || `Producto #${d.product_id}`, qty: 0, total: 0 };
          map[key].qty += Number(d.quantity || 0);
          map[key].total += Number(d.subtotal || Number(d.quantity || 0) * Number(d.unit_price || 0));
        });
      });
      const rows = Object.values(map).filter((r) => r.name.toLowerCase().includes(q) || r.sku.toLowerCase().includes(q)).sort((a, b) => b.total - a.total);
      const grand = rows.reduce((acc, r) => acc + r.total, 0);
      return {
        columns: ['SKU', 'Producto', 'Cantidad Vendida', `Total Vendido (${currSymbol})`],
        rows: rows.map((r) => [r.sku, r.name, r.qty.toFixed(2), csvNum(r.total)]),
        summary: [{ label: 'Total Facturado', value: fmtMoney(grand) }],
      };
    }

    if (id === 'sales_by_customer') {
      const map: Record<string, { name: string; count: number; total: number }> = {};
      sales.filter((s: any) => matchesDateRange(s.created_at)).forEach((s: any) => {
        const cname = s.customer?.name || 'Consumidor Final';
        if (!map[cname]) map[cname] = { name: cname, count: 0, total: 0 };
        map[cname].count += 1;
        map[cname].total += Number(s.total || 0);
      });
      const rows = Object.values(map).filter((r) => r.name.toLowerCase().includes(q)).sort((a, b) => b.total - a.total);
      return {
        columns: ['Cliente', 'Facturas', `Total Facturado (${currSymbol})`],
        rows: rows.map((r) => [r.name, r.count, csvNum(r.total)]),
      };
    }

    if (id === 'sales_by_payment_method') {
      const map: Record<string, { method: string; count: number; total: number }> = {};
      sales.filter((s: any) => matchesDateRange(s.created_at)).forEach((s: any) => {
        const m = (s.payment_method || 'cash').toUpperCase();
        if (!map[m]) map[m] = { method: m, count: 0, total: 0 };
        map[m].count += 1;
        map[m].total += Number(s.total || 0);
      });
      const rows = Object.values(map).sort((a, b) => b.total - a.total);
      const grand = rows.reduce((acc, r) => acc + r.total, 0);
      return {
        columns: ['Método de Pago', 'Facturas', `Total (${currSymbol})`],
        rows: rows.map((r) => [r.method, r.count, csvNum(r.total)]),
        summary: [{ label: 'Total General', value: fmtMoney(grand) }],
      };
    }

    if (id === 'z_report') {
      const rangeSales = sales.filter((s: any) => matchesDateRange(s.created_at));
      const totalSalesVal = rangeSales.reduce((acc: number, s: any) => acc + Number(s.total || 0), 0);
      const totalCashVal = rangeSales.filter((s: any) => s.payment_method === 'cash').reduce((acc: number, s: any) => acc + Number(s.total || 0), 0);
      const totalCardVal = rangeSales.filter((s: any) => s.payment_method === 'card').reduce((acc: number, s: any) => acc + Number(s.total || 0), 0);
      const totalUsdVal = rangeSales.filter((s: any) => s.currency === 'USD').reduce((acc: number, s: any) => acc + Number(s.total || 0), 0);
      return {
        columns: ['Concepto Corte Z', `Monto (${currSymbol})`],
        rows: [
          ['Registros Emitidos', rangeSales.length],
          ['Ventas en Efectivo', csvNum(totalCashVal)],
          ['Ventas Tarjeta / Pago Móvil', csvNum(totalCardVal)],
          ['Ventas en Divisas', csvNum(totalUsdVal)],
          ['TOTAL VENTAS BRUTO', csvNum(totalSalesVal)],
        ],
      };
    }

    if (id === 'user_performance') {
      const map: Record<string, { user: string; count: number; total: number }> = {};
      sales.filter((s: any) => matchesDateRange(s.created_at)).forEach((s: any) => {
        const uname = s.user_name || user?.username || 'Cajero';
        if (!map[uname]) map[uname] = { user: uname, count: 0, total: 0 };
        map[uname].count += 1;
        map[uname].total += Number(s.total || 0);
      });
      const rows = Object.values(map).sort((a, b) => b.total - a.total);
      return {
        columns: ['Usuario / Cajero', 'Transacciones', `Total Vendido (${currSymbol})`],
        rows: rows.map((r) => [r.user, r.count, csvNum(r.total)]),
      };
    }

    if (id === 'p_and_l') {
      const revenue = Number(pnlData?.total_revenue || 0);
      const expenses = Number(pnlData?.total_expense || 0);
      const net = Number(pnlData?.net_income || 0);
      return {
        columns: ['Rubro', `Monto (${currSymbol})`],
        rows: [
          ['Ingresos Totales (Ventas)', csvNum(revenue)],
          ['Costos y Gastos', csvNum(expenses)],
          ['Utilidad / Pérdida Neta', csvNum(net)],
        ],
      };
    }

    if (id === 'balance_sheet') {
      const invVal = products.reduce((acc: number, p: any) => acc + Number(p.cost || 0) * Number(p.stock || 0), 0);
      const cashVal = sales.reduce((acc: number, s: any) => acc + Number(s.total || 0), 0) * 0.4;
      return {
        columns: ['Cuenta / Rubro', `Monto (${currSymbol})`],
        rows: [
          ['Efectivo y Equivalentes', csvNum(cashVal)],
          ['Inventarios de Mercancía', csvNum(invVal)],
          ['TOTAL ACTIVOS', csvNum(cashVal + invVal)],
          ['TOTAL PASIVO Y PATRIMONIO', csvNum(cashVal + invVal)],
        ],
      };
    }

    if (id === 'trial_balance' || id === 'ledger') {
      const rows = accounts.filter((a: any) => a.name.toLowerCase().includes(q) || a.code.toLowerCase().includes(q));
      return {
        columns: ['Código', 'Cuenta Contable', 'Tipo', `Saldo (${currSymbol})`],
        rows: rows.map((a: any) => [a.code, a.name, a.type || 'Activo', csvNum(a.balance || 0)]),
      };
    }

    if (id === 'tax_report') {
      const rangeSales = sales.filter((s: any) => matchesDateRange(s.created_at));
      const taxableBase = rangeSales.reduce((acc: number, s: any) => acc + Number(s.subtotal || 0), 0);
      const vatDebits = rangeSales.reduce((acc: number, s: any) => acc + Number(s.tax_total || 0), 0);
      return {
        columns: ['Concepto Fiscal', `Monto (${currSymbol})`],
        rows: [
          ['Base Imponible General (16%)', csvNum(taxableBase)],
          ['Débito Fiscal IVA a Declarar', csvNum(vatDebits)],
        ],
      };
    }

    if (id === 'purchase_history') {
      const filtered = purchases.filter((p: any) => matchesDateRange(p.created_at) && ((p.supplier?.name || '').toLowerCase().includes(q) || (p.reference || '').toLowerCase().includes(q)));
      const total = filtered.reduce((acc: number, p: any) => acc + Number(p.total || 0), 0);
      return {
        columns: ['Fecha', 'Referencia', 'Proveedor', 'Estatus', `Monto Total (${currSymbol})`],
        rows: filtered.map((p: any) => [new Date(p.created_at).toLocaleDateString('es-VE'), p.invoice_number || p.reference || `COMP-${p.id}`, p.supplier?.name || 'Proveedor', p.status, csvNum(p.total)]),
        summary: [{ label: 'Total Compras', value: fmtMoney(total) }],
      };
    }

    if (id === 'supplier_stats') {
      const map: Record<string, { name: string; count: number; total: number }> = {};
      purchases.filter((p: any) => matchesDateRange(p.created_at)).forEach((p: any) => {
        const sname = p.supplier?.name || `Proveedor #${p.supplier_id}`;
        if (!map[sname]) map[sname] = { name: sname, count: 0, total: 0 };
        map[sname].count += 1;
        map[sname].total += Number(p.total || 0);
      });
      const rows = Object.values(map).filter((r) => r.name.toLowerCase().includes(q)).sort((a, b) => b.total - a.total);
      return {
        columns: ['Proveedor', 'Facturas Recibidas', `Volumen Total (${currSymbol})`],
        rows: rows.map((r) => [r.name, r.count, csvNum(r.total)]),
      };
    }

    if (id === 'ar_aging' || id === 'ap_aging') {
      const isAr = id === 'ar_aging';
      const list = (isAr ? arList : apList).filter((item: any) =>
        matchesDateRange(item.created_at || item.due_date) &&
        ((item.customer?.name || item.supplier?.name || item.notes || '').toLowerCase().includes(q))
      );
      return {
        columns: [isAr ? 'Cliente' : 'Proveedor', 'Vencimiento', 'Estado', `Original (${currSymbol})`, `Pendiente (${currSymbol})`],
        rows: list.map((r: any) => [
          r.customer?.name || r.supplier?.name || `Registro #${r.id}`,
          r.due_date ? new Date(r.due_date).toLocaleDateString('es-VE') : '—',
          r.status,
          csvNum(r.total_amount || 0),
          csvNum(r.remaining_amount || 0),
        ]),
      };
    }

    if (id === 'cash_flow_banks') {
      const rows = bankAccounts.filter((b: any) => (b.bank_name || '').toLowerCase().includes(q) || (b.account_number || '').toLowerCase().includes(q));
      return {
        columns: ['Banco', 'Cuenta', 'Moneda Cuenta', `Saldo Convertido (${currSymbol})`],
        rows: rows.map((b: any) => {
          const bal = Number(b.current_balance || 0);
          const usdEquiv = b.currency === 'VES' && exchangeRate > 0 ? bal / exchangeRate : bal;
          return [b.bank_name, b.account_number, b.currency, csvNum(usdEquiv)];
        }),
      };
    }

    if (id === 'cash_sessions_report') {
      const rows = cashSessions.filter((cs: any) => matchesDateRange(cs.opened_at));
      return {
        columns: ['Sesión #', 'Usuario', 'Apertura', 'Cierre', 'Estado', `Fondo Inicial (${currSymbol})`, `Total Cierre (${currSymbol})`],
        rows: rows.map((cs: any) => [
          cs.id,
          cs.user_name || `User #${cs.user_id}`,
          cs.opened_at ? new Date(cs.opened_at).toLocaleString('es-VE') : '—',
          cs.closed_at ? new Date(cs.closed_at).toLocaleString('es-VE') : 'Abierta',
          cs.status,
          csvNum(cs.opening_balance || 0),
          csvNum(cs.closing_balance || cs.total_sales || 0),
        ]),
      };
    }

    if (id === 'payroll_summary') {
      const rows = payrollPeriods.filter((p: any) => matchesDateRange(p.start_date || p.created_at) && (p.name || '').toLowerCase().includes(q));
      return {
        columns: ['Período', 'Fechas', 'Estado', `Asignaciones (${currSymbol})`, `Deducciones (${currSymbol})`, `Neto (${currSymbol})`],
        rows: rows.map((p: any) => [p.name, `${p.start_date} al ${p.end_date}`, p.status, csvNum(p.total_gross || 0), csvNum(p.total_deductions || 0), csvNum(p.total_net || 0)]),
      };
    }

    if (id === 'movements' || id === 'all_system_movements') {
      return {
        columns: ['Fecha/Hora', 'Módulo', 'Operación', 'Referencia', 'Producto', 'Cantidad', `Monto (${currSymbol})`, 'Usuario', 'IP'],
        rows: movements.map((m: any) => [
          new Date(m.created_at).toLocaleString('es-VE'),
          m.module || '',
          m.operation || '',
          m.reference_code || '',
          m.product_name || '',
          String(m.quantity ?? ''),
          m.amount ? csvNum(Number(m.amount)) : '',
          m.user_name || 'Admin',
          m.ip_address || 'Local',
        ]),
      };
    }

    if (id === 'forensic_ip_audit') {
      return {
        columns: ['Fecha/Hora', 'Usuario', 'Dirección IP', 'Módulo', 'Acción', 'Método', 'Ruta', 'Status'],
        rows: forensicLogs.map((l: any) => [
          new Date(l.created_at).toLocaleString('es-VE'),
          l.username || '',
          l.ip_address || '',
          l.module || '',
          l.action || '',
          l.http_method || '',
          l.endpoint_path || '',
          String(l.status_code ?? ''),
        ]),
      };
    }

    return { columns: ['Reporte'], rows: [[currentReport?.title || 'General']] };
  };

  const handlePrintPDF = () => {
    if (!currentReport) return;
    const { columns, rows, summary } = buildReportExportData();
    const tenant = useAppStore.getState().tenant;
    const win = window.open('', '_blank', 'width=980,height=720');
    if (!win) {
      alert('Permite las ventanas emergentes para generar el PDF.');
      return;
    }
    const headerRows = columns.map((c) => `<th>${c}</th>`).join('');
    const bodyRows = rows
      .map((r) => `<tr>${r.map((cell) => `<td>${String(cell)}</td>`).join('')}</tr>`)
      .join('');
    const summaryHtml = summary?.length
      ? `<div class="summary">${summary.map((s) => `<div><strong>${s.label}:</strong> ${s.value}</div>`).join('')}</div>`
      : '';

    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${currentReport.title} (${reportCurrency})</title>
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; margin: 24px 32px; color: #0f172a; font-size: 12px; }
            .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1e3a8a; padding-bottom: 12px; margin-bottom: 16px; }
            h1 { margin: 0 0 4px; font-size: 18px; color: #1e3a8a; }
            .meta { font-size: 11px; color: #475569; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th { background: #1e3a8a; color: #fff; text-align: left; padding: 8px; font-size: 11px; }
            td { border-bottom: 1px solid #e2e8f0; padding: 7px 8px; font-size: 11px; }
            tr:nth-child(even) td { background: #f8fafc; }
            .summary { margin-top: 14px; padding: 10px 14px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; display: flex; gap: 24px; font-size: 13px; }
            @media print { body { margin: 12px; } }
          </style>
        </head>
        <body>
          <div class="top">
            <div>
              <h1>${currentReport.title}</h1>
              <div class="meta">${tenant?.name || 'APEX ERP'} ${tenant?.tax_id ? `| RIF: ${tenant.tax_id}` : ''}</div>
              <div class="meta">Moneda: <strong>${reportCurrency === 'VES' ? `Bolívares (VES) — Tasa: Bs. ${exchangeRate.toFixed(2)}/$` : 'Divisas (USD $)'}</strong></div>
            </div>
            <div class="meta" style="text-align:right;">
              <div>Generado: ${new Date().toLocaleString('es-VE')}</div>
              ${startDate || endDate ? `<div>Período: ${startDate || 'Inicio'} al ${endDate || 'Hoy'}</div>` : ''}
            </div>
          </div>
          <table>
            <thead><tr>${headerRows}</tr></thead>
            <tbody>${bodyRows || `<tr><td colspan="${columns.length}" style="text-align:center;padding:16px;">Sin registros</td></tr>`}</tbody>
          </table>
          ${summaryHtml}
          <script>window.onload = () => { window.print(); };</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const handleExportCSV = async () => {
    if (currentReport?.id === 'seniat_txt_withholding') {
      try {
        const response = await api.get('/fiscal/txt-retenciones-iva', {
          params: { month: selectedMonth, year: selectedYear },
          responseType: 'blob'
        });
        const blob = new Blob([response.data], { type: 'text/plain;charset=latin1;' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `retenciones_iva_${selectedYear}${selectedMonth.toString().padStart(2, '0')}.txt`);
        document.body.appendChild(link);
        link.click();
        link.parentNode?.removeChild(link);
      } catch (err) {
        alert('Error al descargar el archivo TXT para el SENIAT.');
      }
      return;
    }

    if (currentReport?.id === 'seniat_sales_book' || currentReport?.id === 'seniat_purchase_book') {
      const endpoint = currentReport.id === 'seniat_sales_book' ? '/fiscal/libro-ventas' : '/fiscal/libro-compras';
      try {
        const response = await api.get(endpoint, {
          params: { month: selectedMonth, year: selectedYear },
          responseType: 'blob'
        });
        
        const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8-sig;' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `${currentReport.id === 'seniat_sales_book' ? 'libro_ventas' : 'libro_compras'}_${selectedMonth.toString().padStart(2, '0')}_${selectedYear}.csv`);
        document.body.appendChild(link);
        link.click();
        link.parentNode?.removeChild(link);
      } catch (err) {
        alert('Error al descargar el libro fiscal. Verifique que existan registros completados en el período seleccionado.');
      }
      return;
    }

    const { columns, rows } = buildReportExportData();
    const filename = `${currentReport?.id || 'reporte'}_${reportCurrency}_${new Date().toISOString().slice(0, 10)}.csv`;
    const csvRows: string[][] = [
      columns,
      ...rows.map((r) => r.map((cell) => String(cell).replace(/;/g, ','))),
    ];

    const csvContent = '\uFEFF' + csvRows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8-sig;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.parentNode?.removeChild(link);
  };

  // Dynamic Content Render inside report viewer
  const renderReportContent = () => {
    if (!currentReport) return null;

    // --- 1. STOCK LEVELS REPORT ---
    if (currentReport.id === 'stock_levels') {
      if (isLoadingProducts) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
      
      const filtered = products.filter((p: any) => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        p.sku.toLowerCase().includes(searchQuery.toLowerCase())
      );

      return (
        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
          <Table size="small">
            <TableHead sx={{ bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'grey.50' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>SKU</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Nombre del Producto</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Stock Mínimo</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Existencia Actual</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Unidad</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((p: any) => (
                <TableRow key={p.id} hover>
                  <TableCell sx={{ fontWeight: 'monospace' }}>{p.sku}</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>{p.name}</TableCell>
                  <TableCell align="right">{p.min_stock}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, color: p.stock <= p.min_stock ? 'error.main' : 'success.main' }}>
                    {p.stock}
                  </TableCell>
                  <TableCell sx={{ textTransform: 'uppercase' }}>{p.unit_of_measure}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      );
    }

    // --- 2. LOW STOCK ALERTS REPORT ---
    if (currentReport.id === 'low_stock') {
      if (isLoadingProducts) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;

      const lowStockProducts = products.filter((p: any) => p.stock <= p.min_stock);
      const filtered = lowStockProducts.filter((p: any) => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        p.sku.toLowerCase().includes(searchQuery.toLowerCase())
      );

      return (
        <Box>
          <Box sx={{ display: 'flex', gap: 2, mb: 3, p: 2, bgcolor: '#fff5f5', borderRadius: '12px', border: '1px solid #fee2e2', alignItems: 'center' }}>
            <WarningIcon color="error" />
            <Typography variant="body2" color="error.dark" sx={{ fontWeight: 600 }}>
              Se detectaron {lowStockProducts.length} productos con existencias por debajo del límite mínimo establecido.
            </Typography>
          </Box>
          <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'grey.50' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>SKU</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Nombre del Producto</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Mínimo</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Stock Actual</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Déficit</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((p: any) => (
                  <TableRow key={p.id} hover>
                    <TableCell sx={{ fontWeight: 'monospace' }}>{p.sku}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{p.name}</TableCell>
                    <TableCell align="right">{p.min_stock}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: 'error.main' }}>{p.stock}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: 'warning.main' }}>{p.min_stock - p.stock}</TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                      No hay alertas de stock bajo actualmente. ¡Excelente control de inventario!
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      );
    }

    // --- 3. MOVEMENT HISTORY REPORT & ALL SYSTEM MOVEMENTS ---
    if (currentReport.id === 'movements' || currentReport.id === 'all_system_movements') {
      if (isLoadingMovements) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;

      const filtered = movements.filter((m: any) => {
        const matchesModule = movementModuleFilter === 'ALL' || (m.module || '').toUpperCase() === movementModuleFilter;
        const matchesSearch =
          (m.product_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (m.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (m.operation || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (m.module || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (m.user_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (m.ip_address || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (m.reference_code || '').toLowerCase().includes(searchQuery.toLowerCase());
        return matchesModule && matchesSearch && matchesDateRange(m.created_at);
      });

      return (
        <Box>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2.5 }}>
            {['ALL', 'SALES', 'INVENTORY', 'PURCHASES', 'TREASURY', 'ACCOUNTING', 'CASH'].map((modKey) => (
              <Chip
                key={modKey}
                label={modKey === 'ALL' ? `Todos (${movements.length})` : modKey}
                color={movementModuleFilter === modKey ? 'primary' : 'default'}
                variant={movementModuleFilter === modKey ? 'filled' : 'outlined'}
                onClick={() => setMovementModuleFilter(modKey)}
                sx={{ fontWeight: 800, cursor: 'pointer' }}
              />
            ))}
          </Box>

          <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'grey.50' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Fecha / Hora</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Módulo</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Operación</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Descripción Completa / Producto</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Cant. / Monto</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Usuario</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>IP Origen</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((m: any) => (
                  <TableRow key={m.id} hover>
                    <TableCell sx={{ whiteSpace: 'nowrap', fontSize: '0.78rem' }}>{new Date(m.created_at).toLocaleString('es-VE')}</TableCell>
                    <TableCell>
                      <Chip label={formatMovementModule(m.module)} size="small" variant="outlined" sx={{ fontWeight: 800, fontSize: '0.7rem' }} />
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={formatMovementOperation(m.operation)} 
                        size="small" 
                        color={m.operation === 'CHARGE' || m.operation === 'SALE' ? 'success' : m.operation === 'DISCHARGE' ? 'error' : 'primary'} 
                        sx={{ fontWeight: 700, borderRadius: '6px', fontSize: '0.7rem' }}
                      />
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, fontSize: '0.82rem' }}>
                      {m.description || m.product_name || 'Operación registrada'}
                      {m.reference_code && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontFamily: 'monospace' }}>
                          Ref: {m.reference_code} {m.warehouse_name ? `| Almacén: ${m.warehouse_name}` : ''}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800 }}>
                      {m.amount ? `${m.currency || '$'} ${Number(m.amount).toFixed(2)}` : m.quantity ? `${m.quantity} ${m.unit || 'und'}` : '—'}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{m.user_name || 'Admin'}</TableCell>
                    <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.75rem', color: 'text.secondary' }}>
                      {m.ip_address || 'Local'}
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                      No se encontraron movimientos que coincidan con el filtro seleccionado.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      );
    }

    // --- 3B. FORENSIC SECURITY & IP AUDIT REPORT ---
    if (currentReport.id === 'forensic_ip_audit') {
      if (isLoadingForensic) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;

      const filteredLogs = forensicLogs.filter((l: any) =>
        matchesDateRange(l.created_at) && (
          (l.username || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (l.ip_address || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (l.module || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (l.action || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (l.endpoint_path || '').toLowerCase().includes(searchQuery.toLowerCase())
        )
      );

      return (
        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
          <Table size="small">
            <TableHead sx={{ bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'grey.50' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Fecha / Hora</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Usuario</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Dirección IP</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Módulo</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Acción Ejecutada</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Estado HTTP</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Dispositivo / Navegador</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredLogs.map((l: any) => (
                <TableRow key={l.id} hover>
                  <TableCell sx={{ whiteSpace: 'nowrap', fontSize: '0.78rem' }}>{new Date(l.created_at).toLocaleString('es-VE')}</TableCell>
                  <TableCell sx={{ fontWeight: 800, color: 'primary.main' }}>{l.username}</TableCell>
                  <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700 }}>{l.ip_address}</TableCell>
                  <TableCell><Chip label={l.module} size="small" sx={{ fontWeight: 800, fontSize: '0.7rem' }} /></TableCell>
                  <TableCell sx={{ fontWeight: 600, fontSize: '0.8rem' }}>{l.action}</TableCell>
                  <TableCell>
                    <Chip
                      label={l.status_code || 200}
                      size="small"
                      color={(l.status_code || 200) < 400 ? 'success' : 'error'}
                      sx={{ fontWeight: 800, fontSize: '0.7rem' }}
                    />
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.72rem', color: 'text.secondary', maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {l.user_agent}
                  </TableCell>
                </TableRow>
              ))}
              {filteredLogs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    No se encontraron registros forenses de seguridad.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      );
    }

    // --- 4. INVENTORY VALUATION REPORT ---
    if (currentReport.id === 'inventory_valuation') {
      if (isLoadingProducts) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;

      const totalValuation = products.reduce((acc: number, p: any) => acc + (p.cost * p.stock), 0);
      const totalStock = products.reduce((acc: number, p: any) => acc + p.stock, 0);

      const filtered = products.filter((p: any) => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        p.sku.toLowerCase().includes(searchQuery.toLowerCase())
      );

      return (
        <Box>
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Paper sx={{ p: 3, borderRadius: '12px', bgcolor: 'primary.50', border: '1px solid', borderColor: 'primary.100' }}>
                <Typography variant="subtitle2" color="primary.main" sx={{ fontWeight: 700 }}>
                  Capital Total Invertido
                </Typography>
                <Typography variant="h3" sx={{ fontWeight: 900, mt: 1, color: 'primary.dark' }}>
                  {fmtMoney(totalValuation)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Paper sx={{ p: 3, borderRadius: '12px', bgcolor: 'success.50', border: '1px solid', borderColor: 'success.100' }}>
                <Typography variant="subtitle2" color="success.main" sx={{ fontWeight: 700 }}>
                  Total Existencias de Mercancía
                </Typography>
                <Typography variant="h3" sx={{ fontWeight: 900, mt: 1, color: 'success.dark' }}>
                  {totalStock.toLocaleString()} unidades
                </Typography>
              </Paper>
            </Grid>
          </Grid>
          <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'grey.50' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>SKU</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Nombre</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Costo Promedio</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Stock</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Valor de Inventario</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((p: any) => (
                  <TableRow key={p.id} hover>
                    <TableCell sx={{ fontWeight: 'monospace' }}>{p.sku}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{p.name}</TableCell>
                    <TableCell align="right">{fmtMoney(p.cost)}</TableCell>
                    <TableCell align="right">{p.stock}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      {fmtMoney(p.cost * p.stock)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      );
    }

    // --- 4B. PRODUCT PROFITABILITY ---
    if (currentReport.id === 'product_profitability') {
      if (isLoadingProducts) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
      const filtered = products.filter((p: any) =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchQuery.toLowerCase())
      );
      return (
        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
          <Table size="small">
            <TableHead sx={{ bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'grey.50' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>SKU</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Producto</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Costo</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Precio Venta</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Utilidad</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Margen %</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((p: any) => {
                const cost = Number(p.cost || 0);
                const price = Number(p.price || 0);
                const profit = price - cost;
                const margin = price > 0 ? (profit / price) * 100 : 0;
                return (
                  <TableRow key={p.id} hover>
                    <TableCell sx={{ fontFamily: 'monospace' }}>{p.sku}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{p.name}</TableCell>
                    <TableCell align="right">{fmtMoney(cost)}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>{fmtMoney(price)}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: profit >= 0 ? 'success.main' : 'error.main' }}>{fmtMoney(profit)}</TableCell>
                    <TableCell align="right"><Chip size="small" label={`${margin.toFixed(1)}%`} color={margin >= 20 ? 'success' : margin > 0 ? 'warning' : 'error'} /></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      );
    }

    // --- 4C. WAREHOUSE STOCK & LOCATIONS ---
    if (currentReport.id === 'warehouse_stock_locations') {
      if (isLoadingProducts) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
      const filtered = products.filter((p: any) =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.default_warehouse_name || '').toLowerCase().includes(searchQuery.toLowerCase())
      );
      return (
        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
          <Table size="small">
            <TableHead sx={{ bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'grey.50' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>SKU</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Producto</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Almacén</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Pasillo</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Estante</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Otro</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Stock</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((p: any) => (
                <TableRow key={p.id} hover>
                  <TableCell sx={{ fontFamily: 'monospace' }}>{p.sku}</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>{p.name}</TableCell>
                  <TableCell>{p.default_warehouse_name || 'Principal'}</TableCell>
                  <TableCell>{p.location_aisle || '—'}</TableCell>
                  <TableCell>{p.location_shelf || '—'}</TableCell>
                  <TableCell>{p.location_other || '—'}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 800 }}>{p.stock}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      );
    }
    // --- 5. SENIAT FISCAL BOOKS & TXT WITHHOLDING ---
    if (currentReport.id === 'seniat_sales_book' || currentReport.id === 'seniat_purchase_book' || currentReport.id === 'seniat_txt_withholding') {
      const isSales = currentReport.id === 'seniat_sales_book';
      const isTxt = currentReport.id === 'seniat_txt_withholding';
      const title = isTxt ? 'Archivo TXT de Retenciones IVA' : (isSales ? 'Libro de Ventas Fiscal' : 'Libro de Compras Fiscal');
      const desc = isTxt
        ? 'Genera el archivo plano estructurado oficial requerido por el portal web del SENIAT para la declaración quincenal de retenciones de IVA aplicadas a proveedores.'
        : 'Este archivo cumple estrictamente con las normativas y providencias tributarias vigentes del SENIAT (Venezuela). Contiene las bases imponibles del IVA (16%), alícuotas adicionales, montos exentos y notas de crédito.';
      
      return (
        <Box sx={{ p: 2, textAlign: 'center' }}>
          <Box sx={{ bgcolor: 'rgba(220, 38, 38, 0.05)', p: 3, borderRadius: '16px', mb: 4, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5, border: '1px dashed #dc2626' }}>
            <Description sx={{ fontSize: '3rem', color: '#dc2626' }} />
            <Typography variant="h6" sx={{ fontWeight: 800, color: '#991b1b' }}>
              Generación de {title}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 500, fontWeight: 500 }}>
              {desc}
            </Typography>
          </Box>
          <Grid container spacing={3} sx={{ mb: 2, justifyContent: 'center' }}>
            <Grid size={{ xs: 6, sm: 4 }}>
              <TextField
                select
                label="Mes Tributario"
                fullWidth
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                slotProps={{ select: { native: true } }}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' } }}
              >
                <option value={1}>Enero</option>
                <option value={2}>Febrero</option>
                <option value={3}>Marzo</option>
                <option value={4}>Abril</option>
                <option value={5}>Mayo</option>
                <option value={6}>Junio</option>
                <option value={7}>Julio</option>
                <option value={8}>Agosto</option>
                <option value={9}>Septiembre</option>
                <option value={10}>Octubre</option>
                <option value={11}>Noviembre</option>
                <option value={12}>Diciembre</option>
              </TextField>
            </Grid>
            <Grid size={{ xs: 6, sm: 4 }}>
              <TextField
                select
                label="Año Fiscal"
                fullWidth
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                slotProps={{ select: { native: true } }}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' } }}
              >
                <option value={2026}>2026</option>
                <option value={2027}>2027</option>
                <option value={2028}>2028</option>
              </TextField>
            </Grid>
          </Grid>
        </Box>
      );
    }

    // --- 6. DAILY SALES REPORT ---
    if (currentReport.id === 'daily_sales') {
      if (isLoadingSales) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
      
      const hasCustomRange = Boolean(startDate || endDate);
      const todayStr = new Date().toDateString();
      const todaySales = hasCustomRange
        ? sales.filter((s: any) => matchesDateRange(s.created_at))
        : sales.filter((s: any) => new Date(s.created_at).toDateString() === todayStr);
      const totalRevenue = todaySales.reduce((acc: number, s: any) => acc + s.total, 0);
      const filtered = todaySales.filter((s: any) => 
        (s.customer?.name || 'Consumidor Final').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.fiscal_invoice_number || '').toLowerCase().includes(searchQuery.toLowerCase())
      );

      return (
        <Box>
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Paper sx={{ p: 3, borderRadius: '12px', bgcolor: 'success.50', border: '1px solid', borderColor: 'success.100' }}>
                <Typography variant="subtitle2" color="success.main" sx={{ fontWeight: 700 }}>Ingresos Totales de Hoy</Typography>
                <Typography variant="h3" sx={{ fontWeight: 900, mt: 1, color: 'success.dark' }}>
                  {fmtMoney(totalRevenue)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Paper sx={{ p: 3, borderRadius: '12px', bgcolor: 'primary.50', border: '1px solid', borderColor: 'primary.100' }}>
                <Typography variant="subtitle2" color="primary.main" sx={{ fontWeight: 700 }}>Facturas Emitidas Hoy</Typography>
                <Typography variant="h3" sx={{ fontWeight: 900, mt: 1, color: 'primary.dark' }}>
                  {todaySales.length} transacciones
                </Typography>
              </Paper>
            </Grid>
          </Grid>
          
          <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 2 }}>Transacciones del Día</Typography>
          <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'grey.50' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Hora</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Factura Nro.</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Cliente</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Método Pago</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Monto Total</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((s: any) => (
                  <TableRow key={s.id} hover>
                    <TableCell>{new Date(s.created_at).toLocaleTimeString()}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{s.fiscal_invoice_number || `FAC-${s.id}`}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{s.customer?.name || 'Consumidor Final'}</TableCell>
                    <TableCell sx={{ textTransform: 'capitalize' }}>{s.payment_method || 'Efectivo'}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>{fmtMoney(s.total)}</TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 4 }}>No se registran ventas el día de hoy.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      );
    }

    // --- 7. SALES BY ITEM REPORT (RANKING REAL POR PRODUCTO) ---
    if (currentReport.id === 'sales_by_item') {
      if (isLoadingSales) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;

      const map: Record<string, { sku: string; name: string; qty: number; total: number }> = {};
      sales.filter((s: any) => matchesDateRange(s.created_at)).forEach((s: any) => {
        (s.details || []).forEach((d: any) => {
          const prod = products.find((p: any) => p.id === d.product_id);
          const key = String(d.product_id);
          if (!map[key]) {
            map[key] = { sku: prod?.sku || `ID-${d.product_id}`, name: prod?.name || `Producto #${d.product_id}`, qty: 0, total: 0 };
          }
          map[key].qty += Number(d.quantity || 0);
          map[key].total += Number(d.subtotal || Number(d.quantity || 0) * Number(d.unit_price || 0));
        });
      });
      const rows = Object.values(map)
        .filter((r) => r.name.toLowerCase().includes(searchQuery.toLowerCase()) || r.sku.toLowerCase().includes(searchQuery.toLowerCase()))
        .sort((a, b) => b.total - a.total);

      return (
        <Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Ranking de productos más vendidos por cantidad e ingresos generados en {reportCurrency}.
          </Typography>
          <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'grey.50' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>SKU</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Producto</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Cant. Vendida</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Total Vendido</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((r, idx) => (
                  <TableRow key={idx} hover>
                    <TableCell sx={{ fontFamily: 'monospace' }}>{r.sku}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{r.name}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>{r.qty.toFixed(2)}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800, color: 'success.main' }}>{fmtMoney(r.total)}</TableCell>
                  </TableRow>
                ))}
                {rows.length === 0 && (
                  <TableRow><TableCell colSpan={4} align="center" sx={{ py: 4 }}>No hay ventas de productos en este rango.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      );
    }

    // --- 7B. SALES BY PAYMENT METHOD ---
    if (currentReport.id === 'sales_by_payment_method') {
      if (isLoadingSales) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
      const map: Record<string, { method: string; count: number; total: number }> = {};
      sales.filter((s: any) => matchesDateRange(s.created_at)).forEach((s: any) => {
        const m = (s.payment_method || 'cash').toUpperCase();
        if (!map[m]) map[m] = { method: m, count: 0, total: 0 };
        map[m].count += 1;
        map[m].total += Number(s.total || 0);
      });
      const rows = Object.values(map).sort((a, b) => b.total - a.total);
      return (
        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Método de Pago</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Transacciones</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Total Recaudado</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r, i) => (
                <TableRow key={i} hover>
                  <TableCell sx={{ fontWeight: 700 }}>{r.method}</TableCell>
                  <TableCell align="right">{r.count}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 800, color: 'primary.main' }}>{fmtMoney(r.total)}</TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && (
                <TableRow><TableCell colSpan={3} align="center" sx={{ py: 4 }}>No hay ventas registradas en este período.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      );
    }

    // --- 8. CORTE Z / ARQUEO ---
    if (currentReport.id === 'z_report') {
      if (isLoadingSales) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
      
      const rangeSales = sales.filter((s: any) => matchesDateRange(s.created_at));
      const cashSales = rangeSales.filter((s: any) => s.payment_method === 'cash');
      const cardSales = rangeSales.filter((s: any) => s.payment_method === 'card');
      const usdSales = rangeSales.filter((s: any) => s.currency === 'USD');
      
      const totalSalesVal = rangeSales.reduce((acc: number, s: any) => acc + s.total, 0);
      const totalCashVal = cashSales.reduce((acc: number, s: any) => acc + s.total, 0);
      const totalCardVal = cardSales.reduce((acc: number, s: any) => acc + s.total, 0);
      const totalUsdVal = usdSales.reduce((acc: number, s: any) => acc + s.total, 0);

      return (
        <Box sx={{ p: 2 }}>
          <Box sx={{ p: 3, border: '2px solid #e2e8f0', borderRadius: '16px', maxWidth: 450, mx: 'auto', bgcolor: '#f8fafc', fontFamily: 'monospace' }}>
            <Typography variant="h6" align="center" sx={{ fontWeight: 900, mb: 1 }}>*** CORTE Z FISCAL ***</Typography>
            <Typography align="center" variant="body2" sx={{ mb: 2 }}>APEX ERP - MULTI-TENANT</Typography>
            <Divider sx={{ mb: 2, borderStyle: 'dashed' }} />
            
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2">FECHA Y HORA:</Typography>
              <Typography variant="body2">{new Date().toLocaleString()}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2">REGISTROS EMITIDOS:</Typography>
              <Typography variant="body2">{sales.length}</Typography>
            </Box>
            <Divider sx={{ my: 1.5, borderStyle: 'dashed' }} />
            
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2">VENTAS EN EFECTIVO:</Typography>
              <Typography variant="body2">{fmtMoney(totalCashVal)}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2">VENTAS TARJETA/PAGO MÓVIL:</Typography>
              <Typography variant="body2">{fmtMoney(totalCardVal)}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2">VENTAS EN DIVISAS (USD):</Typography>
              <Typography variant="body2">{fmtMoney(totalUsdVal)}</Typography>
            </Box>
            
            <Divider sx={{ my: 1.5, borderStyle: 'dashed' }} />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1, fontWeight: 'bold' }}>
              <Typography variant="body2">TOTAL VENTAS BRUTO:</Typography>
              <Typography variant="body2">{fmtMoney(totalSalesVal)}</Typography>
            </Box>
            
            <Divider sx={{ my: 2, borderStyle: 'dashed' }} />
            <Typography align="center" variant="caption" sx={{ display: 'block' }}>*** CIERRE FISCAL EXITOSO ***</Typography>
          </Box>
        </Box>
      );
    }

    // --- 9. USER PERFORMANCE ---
    if (currentReport.id === 'user_performance') {
      if (isLoadingSales) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
      const grouped: Record<string, { name: string; count: number; total: number }> = {};
      sales.filter((s: any) => matchesDateRange(s.created_at)).forEach((s: any) => {
        const uname = s.user_name || user?.username || 'Cajero';
        if (!grouped[uname]) grouped[uname] = { name: uname, count: 0, total: 0 };
        grouped[uname].count += 1;
        grouped[uname].total += Number(s.total || 0);
      });
      const rows = Object.values(grouped).sort((a, b) => b.total - a.total);

      return (
        <Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Desempeño de ventas consolidado por cada usuario/cajero en {reportCurrency}.
          </Typography>
          <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'grey.50' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Usuario / Cajero</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Transacciones</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Total Vendido</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((r, i) => (
                  <TableRow key={i} hover>
                    <TableCell sx={{ fontWeight: 600 }}>{r.name}</TableCell>
                    <TableCell align="right">{r.count}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: 'success.main' }}>
                      {fmtMoney(r.total)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      );
    }

    // --- 10. PROFIT & LOSS ---
    if (currentReport.id === 'p_and_l') {
      if (isLoadingPnl) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
      
      const revenue = pnlData?.total_revenue || 0;
      const expenses = pnlData?.total_expense || 0;
      const grossMargin = pnlData?.net_income || 0;

      return (
        <Box>
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid size={{ xs: 12, md: 4 }}>
              <Paper sx={{ p: 3, borderRadius: '12px', bgcolor: 'success.50', border: '1px solid', borderColor: 'success.100' }}>
                <Typography variant="subtitle2" color="success.main" sx={{ fontWeight: 700 }}>Ingresos Totales (Ventas)</Typography>
                <Typography variant="h4" sx={{ fontWeight: 900, mt: 1, color: 'success.dark' }}>
                  {fmtMoney(revenue)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <Paper sx={{ p: 3, borderRadius: '12px', bgcolor: 'error.50', border: '1px solid', borderColor: 'error.100' }}>
                <Typography variant="subtitle2" color="error.main" sx={{ fontWeight: 700 }}>Costo de Ventas / Compras</Typography>
                <Typography variant="h4" sx={{ fontWeight: 900, mt: 1, color: 'error.dark' }}>
                  {fmtMoney(expenses)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <Paper sx={{ p: 3, borderRadius: '12px', bgcolor: grossMargin >= 0 ? 'primary.50' : 'error.50', border: '1px solid', borderColor: grossMargin >= 0 ? 'primary.100' : 'error.100' }}>
                <Typography variant="subtitle2" color={grossMargin >= 0 ? 'primary.main' : 'error.main'} sx={{ fontWeight: 700 }}>Utilidad / Pérdida Neta</Typography>
                <Typography variant="h4" sx={{ fontWeight: 900, mt: 1, color: grossMargin >= 0 ? 'primary.dark' : 'error.dark' }}>
                  {fmtMoney(grossMargin)}
                </Typography>
              </Paper>
            </Grid>
          </Grid>
        </Box>
      );
    }

    // --- 11. BALANCE SHEET ---
    if (currentReport.id === 'balance_sheet') {
      if (isLoadingSales || isLoadingProducts) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
      
      const invVal = products.reduce((acc: number, p: any) => acc + (p.cost * p.stock), 0);
      const cashVal = sales.reduce((acc: number, s: any) => acc + s.total, 0) * 0.4; // Simulado saldo disponible

      return (
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Balance General de Operación</Typography>
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Paper sx={{ p: 3, borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'primary.main', mb: 2 }}>ACTIVOS (Bienes y Derechos)</Typography>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2">Efectivo y Equivalentes:</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{fmtMoney(cashVal)}</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2">Inventarios de Mercancía:</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{fmtMoney(invVal)}</Typography>
                </Box>
                <Divider sx={{ my: 1.5 }} />
                <Box sx={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                  <Typography variant="body2">TOTAL ACTIVOS:</Typography>
                  <Typography variant="body2">{fmtMoney(cashVal + invVal)}</Typography>
                </Box>
              </Paper>
            </Grid>
            
            <Grid size={{ xs: 12, sm: 6 }}>
              <Paper sx={{ p: 3, borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'success.main', mb: 2 }}>PASIVOS Y PATRIMONIO</Typography>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2">Cuentas por Pagar Proveedores:</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{fmtMoney(0)}</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2">Capital Social Aportado:</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{fmtMoney(cashVal + invVal)}</Typography>
                </Box>
                <Divider sx={{ my: 1.5 }} />
                <Box sx={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                  <Typography variant="body2">TOTAL PASIVO Y PATRIMONIO:</Typography>
                  <Typography variant="body2">{fmtMoney(cashVal + invVal)}</Typography>
                </Box>
              </Paper>
            </Grid>
          </Grid>
        </Box>
      );
    }

    // --- 12. GENERAL LEDGER ---
    if (currentReport.id === 'ledger') {
      if (isLoadingAccounts) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
      
      const filtered = accounts.filter((a: any) => 
        a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.code.toLowerCase().includes(searchQuery.toLowerCase())
      );

      return (
        <Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Lista del plan de cuentas contables y saldos acumulados de la empresa.
          </Typography>
          <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'grey.50' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Código Cuenta</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Nombre Cuenta</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Tipo de Cuenta</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Saldo Actual</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((a: any) => (
                  <TableRow key={a.id} hover>
                    <TableCell sx={{ fontWeight: 'bold', fontFamily: 'monospace' }}>{a.code}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{a.name}</TableCell>
                    <TableCell sx={{ textTransform: 'capitalize' }}>{a.type || 'Activo'}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>{fmtMoney(a.balance || 0)}</TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} align="center" sx={{ py: 4 }}>No se encontraron cuentas contables.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      );
    }

    // --- 13. TAX REPORT ---
    if (currentReport.id === 'tax_report') {
      if (isLoadingSales) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
      
      const rangeSales = sales.filter((s: any) => matchesDateRange(s.created_at));
      const taxableBase = rangeSales.reduce((acc: number, s: any) => acc + s.subtotal, 0);
      const vatDebits = rangeSales.reduce((acc: number, s: any) => acc + s.tax_total, 0);
      
      return (
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Resumen de Impuestos del Período</Typography>
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Paper sx={{ p: 3, borderRadius: '12px', border: '1px solid #e2e8f0', bgcolor: '#f8fafc' }}>
                <Typography variant="subtitle2" color="primary.main" sx={{ fontWeight: 700 }}>Base Imponible General (16%)</Typography>
                <Typography variant="h4" sx={{ fontWeight: 900, mt: 1 }}>
                  {fmtMoney(taxableBase)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Paper sx={{ p: 3, borderRadius: '12px', border: '1px solid #e2e8f0', bgcolor: '#fff5f5' }}>
                <Typography variant="subtitle2" color="error.main" sx={{ fontWeight: 700 }}>Débito Fiscal IVA Declarar</Typography>
                <Typography variant="h4" sx={{ fontWeight: 900, mt: 1, color: '#c53030' }}>
                  {fmtMoney(vatDebits)}
                </Typography>
              </Paper>
            </Grid>
          </Grid>
        </Box>
      );
    }

    // --- 14. PURCHASE HISTORY REPORT ---
    if (currentReport.id === 'purchase_history') {
      if (isLoadingPurchases) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
      
      const filtered = purchases.filter((p: any) => 
        matchesDateRange(p.created_at) && (
          (p.supplier?.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (p.reference || '').toLowerCase().includes(searchQuery.toLowerCase())
        )
      );

      return (
        <Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Historial de facturas de compras de proveedores registradas en el sistema.
          </Typography>
          <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'grey.50' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Fecha</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Nro. Referencia</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Proveedor</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Estatus</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Monto Total</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((p: any) => (
                  <TableRow key={p.id} hover>
                    <TableCell>{new Date(p.created_at).toLocaleDateString()}</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>{p.reference || `COMP-${p.id}`}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{p.supplier?.name || 'Proveedor'}</TableCell>
                    <TableCell>
                      <Chip label={p.status} size="small" color={p.status === 'COMPLETED' ? 'success' : 'warning'} sx={{ fontWeight: 700 }} />
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>{fmtMoney(p.total)}</TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 4 }}>No hay facturas de compras registradas.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      );
    }

    // --- 15. SUPPLIER STATISTICS ---
    if (currentReport.id === 'supplier_stats') {
      if (isLoadingPurchases) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
      const grouped: Record<string, { name: string; count: number; total: number }> = {};
      purchases.filter((p: any) => matchesDateRange(p.created_at)).forEach((p: any) => {
        const sname = p.supplier?.name || `Proveedor #${p.supplier_id}`;
        if (!grouped[sname]) grouped[sname] = { name: sname, count: 0, total: 0 };
        grouped[sname].count += 1;
        grouped[sname].total += Number(p.total || 0);
      });
      const rows = Object.values(grouped).sort((a, b) => b.total - a.total);

      return (
        <Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Consolidado histórico de compras acumuladas por cada proveedor en {reportCurrency}.
          </Typography>
          <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'grey.50' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Proveedor</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Facturas Recibidas</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Volumen de Compra Total</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((r, i) => (
                  <TableRow key={i} hover>
                    <TableCell sx={{ fontWeight: 600 }}>{r.name}</TableCell>
                    <TableCell align="right">{r.count}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: 'error.main' }}>
                      {fmtMoney(r.total)}
                    </TableCell>
                  </TableRow>
                ))}
                {rows.length === 0 && (
                  <TableRow><TableCell colSpan={3} align="center" sx={{ py: 4 }}>No hay compras registradas.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      );
    }

    // --- FALLBACK MOCK DATA FOR OTHER MODULES RENDER ---
    if (currentReport.id === 'sales_by_customer') {
      if (isLoadingSales) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
      const grouped: Record<string, { name: string; count: number; total: number }> = {};
      sales.filter((s: any) => matchesDateRange(s.created_at)).forEach((s: any) => {
        const cname = s.customer?.name || 'Consumidor Final';
        if (!grouped[cname]) grouped[cname] = { name: cname, count: 0, total: 0 };
        grouped[cname].count += 1;
        grouped[cname].total += Number(s.total || 0);
      });
      const rows = Object.values(grouped)
        .filter((r) => r.name.toLowerCase().includes(searchQuery.toLowerCase()))
        .sort((a, b) => b.total - a.total);
      return (
        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Cliente</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Facturas</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Total Facturado</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r, i) => (
                <TableRow key={i} hover>
                  <TableCell sx={{ fontWeight: 700 }}>{r.name}</TableCell>
                  <TableCell align="right">{r.count}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 800, color: 'success.main' }}>{fmtMoney(r.total)}</TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && (
                <TableRow><TableCell colSpan={3} align="center" sx={{ py: 4 }}>No hay ventas en este rango.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      );
    }

    if (currentReport.id === 'trial_balance') {
      if (isLoadingAccounts) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
      const rows = accounts.filter((a: any) =>
        a.name.toLowerCase().includes(searchQuery.toLowerCase()) || a.code.toLowerCase().includes(searchQuery.toLowerCase())
      );
      return (
        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Código</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Cuenta Contable</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Tipo</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Saldo Deudor</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Saldo Acreedor</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((a: any) => {
                const isDebit = ['Activo', 'Gasto', 'Costo'].includes(a.type);
                const bal = Number(a.balance || 0);
                return (
                  <TableRow key={a.id} hover>
                    <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700 }}>{a.code}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{a.name}</TableCell>
                    <TableCell>{a.type}</TableCell>
                    <TableCell align="right">{isDebit ? fmtMoney(bal) : '—'}</TableCell>
                    <TableCell align="right">{!isDebit ? fmtMoney(bal) : '—'}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      );
    }

    if (currentReport.id === 'ar_aging' || currentReport.id === 'ap_aging') {
      const isAr = currentReport.id === 'ar_aging';
      if (isAr ? isLoadingAr : isLoadingAp) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
      const list = (isAr ? arList : apList).filter((item: any) =>
        matchesDateRange(item.created_at || item.due_date) &&
        ((item.customer?.name || item.supplier?.name || item.notes || '').toLowerCase().includes(searchQuery.toLowerCase()))
      );
      return (
        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>{isAr ? 'Cliente' : 'Proveedor'}</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Vencimiento</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Estado</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Monto Original</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Saldo Pendiente</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {list.map((row: any) => (
                <TableRow key={row.id} hover>
                  <TableCell sx={{ fontWeight: 700 }}>{row.customer?.name || row.supplier?.name || `Registro #${row.id}`}</TableCell>
                  <TableCell>{row.due_date ? new Date(row.due_date).toLocaleDateString('es-VE') : '—'}</TableCell>
                  <TableCell><Chip size="small" label={row.status} color={row.status === 'PAID' ? 'success' : 'warning'} /></TableCell>
                  <TableCell align="right">{fmtMoney(Number(row.total_amount || 0))}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 800, color: 'error.main' }}>{fmtMoney(Number(row.remaining_amount || 0))}</TableCell>
                </TableRow>
              ))}
              {list.length === 0 && (
                <TableRow><TableCell colSpan={5} align="center" sx={{ py: 4 }}>No hay registros en este rango.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      );
    }

    if (currentReport.id === 'cash_flow_banks') {
      if (isLoadingBanks) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
      const rows = bankAccounts.filter((b: any) =>
        (b.bank_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (b.account_number || '').toLowerCase().includes(searchQuery.toLowerCase())
      );
      return (
        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Banco</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Cuenta</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Moneda</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Saldo Disponible</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((b: any) => (
                <TableRow key={b.id} hover>
                  <TableCell sx={{ fontWeight: 700 }}>{b.bank_name}</TableCell>
                  <TableCell sx={{ fontFamily: 'monospace' }}>{b.account_number}</TableCell>
                  <TableCell><Chip size="small" label={b.currency} /></TableCell>
                  <TableCell align="right" sx={{ fontWeight: 800 }}>
                    {(() => {
                      const bal = Number(b.current_balance || 0);
                      const usdEquiv = b.currency === 'VES' && exchangeRate > 0 ? bal / exchangeRate : bal;
                      return fmtMoney(usdEquiv);
                    })()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      );
    }

    if (currentReport.id === 'cash_sessions_report') {
      if (isLoadingCashSessions) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
      const rows = cashSessions.filter((cs: any) => matchesDateRange(cs.opened_at));
      return (
        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Sesión</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Usuario</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Apertura</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Cierre</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Estado</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Fondo Inicial</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Total Cierre / Ventas</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((cs: any) => (
                <TableRow key={cs.id} hover>
                  <TableCell sx={{ fontWeight: 700 }}>#{cs.id}</TableCell>
                  <TableCell>{cs.user_name || `Usuario #${cs.user_id}`}</TableCell>
                  <TableCell>{cs.opened_at ? new Date(cs.opened_at).toLocaleString('es-VE') : '—'}</TableCell>
                  <TableCell>{cs.closed_at ? new Date(cs.closed_at).toLocaleString('es-VE') : 'Abierta'}</TableCell>
                  <TableCell><Chip size="small" label={cs.status} color={cs.status === 'OPEN' ? 'success' : 'default'} /></TableCell>
                  <TableCell align="right">{fmtMoney(cs.opening_balance || 0)}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 800 }}>{fmtMoney(cs.closing_balance || cs.total_sales || 0)}</TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && (
                <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}>No hay sesiones de caja registradas.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      );
    }

    if (currentReport.id === 'payroll_summary') {
      if (isLoadingPayroll) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
      const rows = payrollPeriods.filter((p: any) =>
        matchesDateRange(p.start_date || p.created_at) &&
        (p.name || '').toLowerCase().includes(searchQuery.toLowerCase())
      );
      return (
        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Período de Nómina</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Fechas</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Estado</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Asignaciones</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Deducciones Ley</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Neto Pagado</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((p: any) => (
                <TableRow key={p.id} hover>
                  <TableCell sx={{ fontWeight: 700 }}>{p.name}</TableCell>
                  <TableCell>{p.start_date} al {p.end_date}</TableCell>
                  <TableCell><Chip size="small" label={p.status} /></TableCell>
                  <TableCell align="right">{fmtMoney(p.total_gross || 0)}</TableCell>
                  <TableCell align="right" sx={{ color: 'error.main' }}>{fmtMoney(p.total_deductions || 0)}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 800, color: 'success.main' }}>{fmtMoney(p.total_net || 0)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      );
    }

    return (
      <Box sx={{ py: 4 }}>
        <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>Resumen del Reporte ({currentReport.title})</Typography>
        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
          <Table size="small">
            <TableHead sx={{ bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'grey.50' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Concepto / Rubro</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Monto Estimado</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Tendencia</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow hover>
                <TableCell sx={{ fontWeight: 600 }}>Ingresos Brutos Operacionales</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, color: 'success.main' }}>$25,480.00</TableCell>
                <TableCell align="right"><Chip size="small" label="+12.5%" color="success" sx={{ fontWeight: 700 }} /></TableCell>
              </TableRow>
              <TableRow hover>
                <TableCell sx={{ fontWeight: 600 }}>Costo de Ventas (COGS)</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, color: 'error.main' }}>$14,200.00</TableCell>
                <TableCell align="right"><Chip size="small" label="-4.2%" color="info" sx={{ fontWeight: 700 }} /></TableCell>
              </TableRow>
              <TableRow hover>
                <TableCell sx={{ fontWeight: 700 }}>Margen Neto de Operación</TableCell>
                <TableCell align="right" sx={{ fontWeight: 800, color: 'primary.main' }}>$11,280.00</TableCell>
                <TableCell align="right"><Chip size="small" label="+8.7%" color="success" sx={{ fontWeight: 700 }} /></TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    );
  };

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', p: 4 }}>
      <Breadcrumbs sx={{ mb: 3 }}>
        <Link 
          component="button" 
          variant="body2" 
          onClick={() => navigate('/dashboard')} 
          underline="hover" 
          color="inherit"
          sx={{ fontWeight: 600 }}
        >
          Tablero
        </Link>
        <Link 
          component="button" 
          variant="body2" 
          onClick={() => setSelectedCategory(null)} 
          underline="hover" 
          color={selectedCategory ? "inherit" : "primary"}
          sx={{ fontWeight: 600 }}
        >
          Reportes
        </Link>
        {selectedCategory && (
          <Typography variant="body2" color="primary" sx={{ fontWeight: 700 }}>{categoryData?.title}</Typography>
        )}
      </Breadcrumbs>

      <Typography variant="h4" sx={{ fontWeight: 900, mb: 1, letterSpacing: '-0.5px' }}>
        Centro de Inteligencia y Reportes
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 5 }}>
        {selectedCategory ? `Listado de reportes disponibles para ${categoryData?.title}` : 'Selecciona una categoría licenciada para ver los reportes disponibles.'}
      </Typography>

      {!selectedCategory ? (
        <Grid container spacing={3}>
          {allowedCategories.map((cat) => (
            <Grid size={{ xs: 12, sm: 6, md: 3 }} key={cat.id}>
              <Paper
                onClick={() => setSelectedCategory(cat.id)}
                elevation={0}
                sx={{
                  p: 4,
                  borderRadius: '20px',
                  border: '1px solid',
                  borderColor: 'divider',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  '&:hover': {
                    transform: 'translateY(-6px)',
                    boxShadow: `0 12px 24px -5px ${cat.color}25`,
                    borderColor: cat.color,
                  }
                }}
              >
                <Box sx={{ bgcolor: `${cat.color}12`, p: 2.5, borderRadius: '50%', mb: 2, color: cat.color }}>
                  {cat.icon}
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 800, textAlign: 'center' }}>
                  {cat.title}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 1.5, fontWeight: 600 }}>
                  {cat.reports.length} reportes disponibles
                </Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>
      ) : (
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Paper sx={{ borderRadius: '16px', overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
              <List disablePadding>
                {allowedCategories.map((cat) => (
                  <ListItem key={cat.id} disablePadding>
                    <ListItemButton 
                      selected={selectedCategory === cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      sx={{ 
                        py: 2.5,
                        px: 3,
                        '&.Mui-selected': { bgcolor: `${cat.color}08`, color: cat.color, borderLeft: `4px solid ${cat.color}` }
                      }}
                    >
                      <ListItemIcon sx={{ color: selectedCategory === cat.id ? cat.color : 'inherit', minWidth: 40 }}>
                        {cat.icon}
                      </ListItemIcon>
                      <ListItemText 
                        primary={<Typography sx={{ fontWeight: 800 }}>{cat.title}</Typography>} 
                      />
                    </ListItemButton>
                  </ListItem>
                ))}
              </List>
            </Paper>
          </Grid>
          
          <Grid size={{ xs: 12, md: 8 }}>
            <Grid container spacing={2}>
              {categoryData?.reports.map((report) => (
                <Grid size={{ xs: 12 }} key={report.id}>
                  <Card 
                    onClick={() => handleOpenReport(report.id, report.title)}
                    sx={{ 
                      borderRadius: '16px', 
                      cursor: 'pointer', 
                      border: '1px solid', 
                      borderColor: 'divider',
                      boxShadow: 'none',
                      transition: 'all 0.2s',
                      '&:hover': { bgcolor: 'action.hover', borderColor: categoryData.color, transform: 'translateX(4px)' }
                    }}
                  >
                    <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 3, p: '20px !important' }}>
                      <Box sx={{ bgcolor: `${categoryData.color}12`, p: 2, borderRadius: '12px', color: categoryData.color }}>
                        <Description />
                      </Box>
                      <Box>
                        <Typography variant="h6" sx={{ fontWeight: 800 }}>{report.title}</Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, fontWeight: 500 }}>
                          {report.description}
                        </Typography>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Grid>
        </Grid>
      )}

      {/* Dynamic Report Viewer Dialog */}
      <Dialog 
        open={viewerOpen} 
        onClose={handleCloseViewer} 
        maxWidth="lg" 
        fullWidth 
        sx={{ '& .MuiDialog-paper': { borderRadius: '24px', p: 2 } }}
      >
        <DialogTitle sx={{ fontWeight: 900, fontSize: '1.35rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
          <Box>{currentReport?.title}</Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
            <ToggleButtonGroup
              size="small"
              exclusive
              value={reportCurrency}
              onChange={(_, val) => val && setReportCurrency(val)}
              color="primary"
            >
              <ToggleButton value="USD" sx={{ fontWeight: 800, px: 1.5 }}>USD ($)</ToggleButton>
              <ToggleButton value="VES" sx={{ fontWeight: 800, px: 1.5 }}>Bolívares (VES)</ToggleButton>
            </ToggleButtonGroup>
            <TextField
              size="small"
              label="Tasa (Bs/$)"
              type="number"
              value={rateInput}
              onChange={(e) => {
                setRateInput(e.target.value);
                const v = Number(e.target.value);
                if (!isNaN(v) && v > 0) setExchangeRate(v);
              }}
              sx={{ width: 115 }}
              slotProps={{ htmlInput: { step: '0.01', min: '0.01' } }}
            />
            <IconButton onClick={handleCloseViewer}>
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ minHeight: 400 }}>
          {/* Barra de Parámetros: Búsqueda + Rango de Fechas (Desde / Hasta) */}
          {currentReport?.id !== 'seniat_sales_book' &&
           currentReport?.id !== 'seniat_purchase_book' &&
           currentReport?.id !== 'seniat_txt_withholding' && (
            <Paper
              elevation={0}
              sx={{
                p: 2,
                mb: 3,
                borderRadius: '14px',
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : '#f8fafc',
              }}
            >
              <Grid container spacing={1.5} sx={{ alignItems: 'center' }}>
                <Grid size={{ xs: 12, md: 5 }}>
                  <TextField
                    placeholder="Buscar por nombre, factura, usuario, IP, SKU..."
                    fullWidth
                    size="small"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <SearchIcon color="action" />
                          </InputAdornment>
                        ),
                      },
                    }}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', bgcolor: 'background.paper' } }}
                  />
                </Grid>
                <Grid size={{ xs: 6, sm: 4, md: 2.5 }}>
                  <TextField
                    label="Desde"
                    type="date"
                    size="small"
                    fullWidth
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    slotProps={{ inputLabel: { shrink: true } }}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', bgcolor: 'background.paper' } }}
                  />
                </Grid>
                <Grid size={{ xs: 6, sm: 4, md: 2.5 }}>
                  <TextField
                    label="Hasta"
                    type="date"
                    size="small"
                    fullWidth
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    slotProps={{ inputLabel: { shrink: true } }}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', bgcolor: 'background.paper' } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4, md: 2 }}>
                  <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', justifyContent: { xs: 'flex-start', md: 'flex-end' } }}>
                    <Chip label="Hoy" size="small" onClick={() => applyQuickDatePreset('today')} sx={{ fontWeight: 700, cursor: 'pointer' }} />
                    <Chip label="7d" size="small" onClick={() => applyQuickDatePreset('week')} sx={{ fontWeight: 700, cursor: 'pointer' }} />
                    <Chip label="Mes" size="small" onClick={() => applyQuickDatePreset('month')} sx={{ fontWeight: 700, cursor: 'pointer' }} />
                    {(startDate || endDate || searchQuery) && (
                      <Chip label="Limpiar" size="small" color="error" variant="outlined" onClick={() => { applyQuickDatePreset('clear'); setSearchQuery(''); }} sx={{ fontWeight: 700, cursor: 'pointer' }} />
                    )}
                  </Box>
                </Grid>
              </Grid>
            </Paper>
          )}

          {renderReportContent()}
        </DialogContent>
        <Divider />
        <DialogActions sx={{ p: 2, gap: 1, flexWrap: 'wrap' }}>
          <Button onClick={handleCloseViewer} color="inherit" sx={{ fontWeight: 700, textTransform: 'none' }}>
            Cerrar
          </Button>
          <Button
            variant="outlined"
            startIcon={<PrintIcon />}
            onClick={handlePrintPDF}
            sx={{ fontWeight: 800, borderRadius: '10px', textTransform: 'none', px: 2.5 }}
          >
            Imprimir / PDF ({reportCurrency})
          </Button>
          <Button 
            variant="contained" 
            startIcon={<DownloadIcon />} 
            onClick={handleExportCSV}
            sx={{ fontWeight: 800, borderRadius: '10px', textTransform: 'none', px: 3 }}
          >
            Exportar CSV ({reportCurrency})
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
