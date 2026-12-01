import { useState } from 'react';
import { 
  Box, Typography, Button, Paper, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, Chip, IconButton, Dialog, 
  DialogTitle, DialogContent, DialogActions, TextField, Grid,
  Snackbar, Alert, CircularProgress, Card, CardContent, Divider, MenuItem
} from '@mui/material';
import { 
  AddRounded as AddIcon, EditRounded as EditIcon, DeleteOutlineRounded as DeleteIcon, 
  RefreshRounded as RefreshIcon, Inventory2Rounded as InventoryIcon, 
  WarningAmberRounded as WarningIcon, ErrorOutlineRounded as ErrorIcon,
  CloudUploadRounded as UploadIcon, DescriptionRounded as TemplateIcon
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axiosConfig';
import { downloadExcelFile, parseSpreadsheetFile } from '../../utils/excelHelper';
import WarehouseLocationSelector from '../../components/WarehouseLocationSelector';

const defaultFormData = {
  name: '',
  sku: '',
  description: '',
  price: 0,
  price_2: 0,
  price_3: 0,
  cost: 0,
  min_stock: 0,
  max_stock: 0,
  unit_of_measure: 'unit',
  tax_exempt: false,
  track_batches: false,
  track_expiry: false,
  image_url: '',
  default_warehouse_id: null as number | null,
  default_bin_id: null as number | null,
  location_aisle: '',
  location_shelf: '',
  location_other: '',
};

export default function InventoryPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<'create' | 'edit'>('create');
  const [formData, setFormData] = useState(defaultFormData);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  
  // Delete confirmation dialog
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<any>(null);

  // Search filter
  const [searchQuery, setSearchQuery] = useState('');
  
  // Import Dialog State
  const [importOpen, setImportOpen] = useState(false);

  // Notification Toast state
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' | 'warning' });

  // 1. Fetch real products from the backend API
  const { data: products = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const response = await api.get('/inventory/products');
      return response.data;
    },
  });

  const { data: wmsAlerts = [] } = useQuery({
    queryKey: ['wms-alerts'],
    queryFn: async () => (await api.get('/inventory/alerts')).data,
    refetchInterval: 15000,
  });

  // 2. Create Product Mutation
  const createMutation = useMutation({
    mutationFn: async (newProduct: typeof defaultFormData) => {
      const response = await api.post('/inventory/products', newProduct);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      showToast('Producto agregado con éxito', 'success');
      handleCloseDialog();
    },
    onError: (error: any) => {
      const detail = error.response?.data?.detail || 'Error al crear el producto';
      showToast(typeof detail === 'string' ? detail : JSON.stringify(detail), 'error');
    }
  });

  // 3. Update Product Mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number, data: typeof defaultFormData }) => {
      const response = await api.put(`/inventory/products/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      showToast('Producto actualizado con éxito', 'success');
      handleCloseDialog();
    },
    onError: (error: any) => {
      const detail = error.response?.data?.detail || 'Error al actualizar el producto';
      showToast(typeof detail === 'string' ? detail : JSON.stringify(detail), 'error');
    }
  });

  // 4. Delete Product Mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await api.delete(`/inventory/products/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      showToast('Producto eliminado con éxito', 'success');
      setDeleteConfirmOpen(false);
      setProductToDelete(null);
    },
    onError: (error: any) => {
      const detail = error.response?.data?.detail || 'Error al eliminar el producto';
      showToast(typeof detail === 'string' ? detail : JSON.stringify(detail), 'error');
    }
  });

  // 5. Import Initial Stock Mutation
  const importMutation = useMutation({
    mutationFn: async (data: any[]) => {
      const response = await api.post('/inventory/import-initial-stock', data);
      return response.data;
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['wms-alerts'] });
      const count = res?.imported ?? 0;
      const errCount = res?.errors?.length ?? 0;
      showToast(
        errCount > 0
          ? `Cargo inicial: ${count} cargados, ${errCount} omitidos (${res.errors[0]}).`
          : `Carga Inicial Exitosa: ${count} productos procesados.`,
        errCount > 0 ? 'error' : 'success'
      );
      setImportOpen(false);
    },
    onError: (error: any) => {
      const detail = error.response?.data?.detail || 'Error en la importación de saldo inicial';
      showToast(typeof detail === 'string' ? detail : JSON.stringify(detail), 'error');
    }
  });

  const showToast = (message: string, severity: 'success' | 'error' | 'warning') => {
    setToast({ open: true, message, severity });
  };

  const handleOpenCreate = () => {
    setDialogMode('create');
    setFormData(defaultFormData);
    setSelectedProductId(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (product: any) => {
    setDialogMode('edit');
    setFormData({
      name: product.name || '',
      sku: product.sku || '',
      description: product.description || '',
      price: product.price || 0,
      price_2: product.price_2 || 0,
      price_3: product.price_3 || 0,
      cost: product.cost || 0,
      min_stock: product.min_stock || 0,
      max_stock: product.max_stock || 0,
      unit_of_measure: product.unit_of_measure || 'unit',
      tax_exempt: product.tax_exempt || false,
      track_batches: product.track_batches || false,
      track_expiry: product.track_expiry || false,
      image_url: product.image_url || '',
      default_warehouse_id: product.default_warehouse_id ?? null,
      default_bin_id: product.default_bin_id ?? null,
      location_aisle: product.location_aisle || '',
      location_shelf: product.location_shelf || '',
      location_other: product.location_other || '',
    });
    setSelectedProductId(product.id);
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setFormData(defaultFormData);
    setSelectedProductId(null);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({
          ...prev,
          image_url: reader.result as string
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDownloadTemplate = () => {
    const headers = ['sku', 'cantidad', 'almacen_id', 'pasillo', 'estante', 'ubicacion_otro', 'referencia', 'notas'];
    const example = ['PROD-001', 100, 1, 'Pasillo A', 'Estante 2', 'Nivel 3', 'INV-INICIAL', 'Saldo inicial almacén principal'];
    downloadExcelFile(headers, [example], 'plantilla_cargo_inicial.xlsx', 'Cargo Inicial');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const rows = await parseSpreadsheetFile(file);
      if (rows.length === 0) {
        showToast('El archivo está vacío o solo contiene encabezados.', 'error');
        return;
      }

      const parsedData = rows
        .map((rowObj: any) => ({
          sku: String(rowObj.sku || '').trim(),
          quantity: parseFloat(rowObj.quantity || rowObj['cantidad'] || '0'),
          warehouse_id: parseInt(rowObj.warehouse_id || rowObj['almacen_id'] || rowObj['almacen'] || '1', 10),
          aisle: String(rowObj.aisle || rowObj['pasillo'] || '').trim() || undefined,
          shelf: String(rowObj.shelf || rowObj['estante'] || rowObj['rack'] || '').trim() || undefined,
          other_location: String(rowObj.other_location || rowObj['ubicacion_otro'] || rowObj['otro'] || rowObj['nivel'] || '').trim() || undefined,
          reference: String(rowObj.reference || rowObj['referencia'] || '').trim() || undefined,
          notes: String(rowObj.notes || rowObj['notas'] || '').trim() || undefined,
        }))
        .filter((item) => item.sku !== '' && item.quantity > 0);

      if (parsedData.length === 0) {
        showToast('No se pudieron procesar filas válidas.', 'error');
        return;
      }

      importMutation.mutate(parsedData);
    } catch (err) {
      showToast('Error al procesar el archivo Excel.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : 
              (name === 'price' || name === 'price_2' || name === 'price_3' || name === 'cost' || name === 'min_stock' || name === 'max_stock') ? Number(value) : value
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.sku) {
      showToast('El nombre y el SKU son obligatorios', 'error');
      return;
    }
    
    if (dialogMode === 'create') {
      createMutation.mutate(formData);
    } else if (dialogMode === 'edit' && selectedProductId !== null) {
      updateMutation.mutate({ id: selectedProductId, data: formData });
    }
  };

  const handleDeleteClick = (product: any) => {
    setProductToDelete(product);
    setDeleteConfirmOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (productToDelete) {
      deleteMutation.mutate(productToDelete.id);
    }
  };

  // Filtering products locally
  const filteredProducts = products.filter((p: any) => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.sku.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Statistics calculation
  const totalProducts = products.length;
  const lowStockProducts = products.filter((p: any) => p.stock > 0 && p.stock <= p.min_stock).length;
  const noStockProducts = products.filter((p: any) => p.stock <= 0).length;

  return (
    <Box sx={{ 
      display: 'flex', 
      flexDirection: 'column', 
      width: '100%',
      maxWidth: 1200, 
      mx: 'auto', 
      mt: 4,
      px: { xs: 2, md: 3 },
      pb: 8
    }}>
      
      {/* 1. Header with Title & Action Button */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-1px', color: 'text.primary' }}>
            Gestión de Inventario
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
            Control en tiempo real de tus productos, niveles de stock y costos
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
          <IconButton onClick={() => refetch()} disabled={isLoading || isRefetching} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '12px' }}>
            {isLoading || isRefetching ? <CircularProgress size={20} /> : <RefreshIcon />}
          </IconButton>
          <Button
            variant="outlined"
            color="warning"
            startIcon={<WarningIcon />}
            onClick={() => navigate('/inventory/warehouses')}
            sx={{ borderRadius: '12px', textTransform: 'none', fontWeight: 700, bgcolor: 'background.paper' }}
          >
            Stock Mínimo por Almacén
          </Button>
          <Button 
            variant="outlined" 
            startIcon={<UploadIcon />} 
            onClick={() => setImportOpen(true)}
            sx={{ borderRadius: '12px', textTransform: 'none', fontWeight: 600, bgcolor: 'background.paper' }}
          >
            Importar Cargo Inicial
          </Button>
          <Button 
            variant="contained" 
            startIcon={<AddIcon />} 
            onClick={handleOpenCreate}
            sx={{ 
              borderRadius: '12px', 
              px: 3, 
              fontWeight: 700,
              boxShadow: '0 4px 14px rgba(37, 99, 235, 0.25)',
              textTransform: 'none'
            }}
          >
            Agregar Producto
          </Button>
        </Box>
      </Box>

      {/* ALARMA DE STOCK MÍNIMO POR ALMACÉN Y PRODUCTO */}
      {wmsAlerts.length > 0 && (
        <Alert
          severity="error"
          sx={{ mb: 3.5, borderRadius: '16px', border: '1px solid', borderColor: 'error.main' }}
          action={
            <Button
              color="error"
              variant="contained"
              size="small"
              onClick={() => navigate('/purchases')}
              sx={{ fontWeight: 800, borderRadius: '8px', textTransform: 'none', whiteSpace: 'nowrap' }}
            >
              Reponer Ahora
            </Button>
          }
        >
          <Typography variant="subtitle2" sx={{ fontWeight: 900 }}>
            🚨 Alarma de Reposición Activa: {wmsAlerts.length} producto(s) próximo(s) a agotarse — ¡Debes reponer!
          </Typography>
          <Typography variant="caption" sx={{ display: 'block', mt: 0.5, fontWeight: 600 }}>
            {wmsAlerts
              .slice(0, 5)
              .map((a: any) => `• ${a.name} en ${a.warehouse_name || 'Almacén'} (Quedan ${a.current_stock} / Mín: ${a.min_stock})`)
              .join('   ')}
          </Typography>
        </Alert>
      )}

      {/* 2. Premium Analytics Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card elevation={0} sx={{ borderRadius: '16px', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, py: '20px !important' }}>
              <Box sx={{ p: 1.5, bgcolor: 'primary.50', color: 'primary.main', borderRadius: '12px' }}>
                <InventoryIcon />
              </Box>
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 800 }}>{totalProducts}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>Total Productos</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card elevation={0} sx={{ borderRadius: '16px', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, py: '20px !important' }}>
              <Box sx={{ p: 1.5, bgcolor: 'warning.50', color: 'warning.main', borderRadius: '12px' }}>
                <WarningIcon />
              </Box>
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 800, color: 'warning.dark' }}>{lowStockProducts}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>Stock Bajo</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card elevation={0} sx={{ borderRadius: '16px', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, py: '20px !important' }}>
              <Box sx={{ p: 1.5, bgcolor: 'error.50', color: 'error.main', borderRadius: '12px' }}>
                <ErrorIcon />
              </Box>
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 800, color: 'error.main' }}>{noStockProducts}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>Sin Stock</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* 3. Search and Actions bar */}
      <Paper elevation={0} sx={{ 
        p: 3, 
        width: '100%',
        borderRadius: '20px', 
        border: '1px solid', 
        borderColor: 'divider',
        bgcolor: 'background.paper',
      }}>
        <Box sx={{ mb: 3 }}>
          <TextField
            fullWidth
            size="small"
            placeholder="Buscar por SKU o Nombre de Producto..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            sx={{ maxWidth: 400, bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'grey.50', borderRadius: '10px', '& fieldset': { borderRadius: '10px' } }}
          />
        </Box>

        {/* 4. Products Table */}
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : (
          <TableContainer sx={{ border: '1px solid', borderColor: 'grey.100', borderRadius: '12px', overflow: 'hidden' }}>
            <Table sx={{ minWidth: 650 }}>
              <TableHead sx={{ bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'grey.50' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>SKU</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Nombre</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Costo</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Precios (P1 / P2 / P3)</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Utilidad Bruta</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Stock Actual</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>U.M.</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Estado</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, pr: 3 }}>Acciones</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredProducts.map((row: any) => {
                  const numPrice = Number(row.price || 0);
                  const numCost = Number(row.cost || 0);
                  const profit = numPrice - numCost;
                  const margin = numPrice > 0 ? (profit / numPrice) * 100 : 0;
                  
                  // Compute real status based on inventory stock summary
                  let stockStatus = 'En Stock';
                  let chipColor: 'success' | 'warning' | 'error' = 'success';
                  
                  if (Number(row.stock || 0) <= 0) {
                    stockStatus = 'Sin Stock';
                    chipColor = 'error';
                  } else if (Number(row.stock || 0) <= Number(row.min_stock || 0)) {
                    stockStatus = 'Stock Bajo';
                    chipColor = 'warning';
                  }

                  return (
                    <TableRow key={row.id} hover sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                      <TableCell sx={{ fontWeight: 700, color: 'text.primary' }}>{row.sku}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>
                        {row.name}
                        {(row.default_warehouse_name || row.location_aisle || row.location_shelf || row.location_other) && (
                          <Typography variant="caption" color="primary.main" sx={{ display: 'block', fontWeight: 700 }}>
                            📍 {[
                              row.default_warehouse_name,
                              row.location_aisle ? `Pasillo ${row.location_aisle}` : '',
                              row.location_shelf ? `Estante ${row.location_shelf}` : '',
                              row.location_other || '',
                            ].filter(Boolean).join(' • ')}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell sx={{ color: 'text.secondary' }}>${numCost.toFixed(2)}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>
                        <Box>P1: <strong>${Number(row.price || 0).toFixed(2)}</strong></Box>
                        {(Number(row.price_2) > 0 || Number(row.price_3) > 0) && (
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: '0.7rem' }}>
                            P2: ${Number(row.price_2 || row.price).toFixed(2)} | P3: ${Number(row.price_3 || row.price).toFixed(2)}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell sx={{ color: profit >= 0 ? 'success.main' : 'error.main', fontWeight: 700 }}>
                        {profit >= 0 ? '+' : ''}${profit.toFixed(2)} <span style={{ fontSize: '0.75rem', opacity: 0.8, marginLeft: '4px' }}>({margin.toFixed(1)}%)</span>
                      </TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>{row.stock}</TableCell>
                      <TableCell sx={{ color: 'text.secondary', textTransform: 'lowercase' }}>{row.unit_of_measure}</TableCell>
                      <TableCell>
                        <Chip 
                          label={stockStatus} 
                          color={chipColor} 
                          size="small" 
                          sx={{ fontWeight: 700, borderRadius: '6px' }}
                        />
                      </TableCell>
                      <TableCell align="right" sx={{ pr: 2 }}>
                        <IconButton 
                          size="small" 
                          color="primary" 
                          onClick={() => handleOpenEdit(row)} 
                          sx={{ bgcolor: 'primary.50', mr: 1, '&:hover': { bgcolor: 'primary.100' } }}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                        <IconButton 
                          size="small" 
                          color="error" 
                          onClick={() => handleDeleteClick(row)}
                          sx={{ bgcolor: 'error.50', '&:hover': { bgcolor: 'error.100' } }}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filteredProducts.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={9} align="center" sx={{ py: 6 }}>
                      <Typography variant="body1" color="text.secondary" sx={{ fontWeight: 600 }}>
                        No se encontraron productos registrados.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* 5. Create / Edit Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: '16px' } }}>
        <form onSubmit={handleSubmit}>
          <DialogTitle sx={{ fontWeight: 800, letterSpacing: '-0.5px' }}>
            {dialogMode === 'create' ? 'Agregar Nuevo Producto' : 'Editar Producto'}
          </DialogTitle>
          <Divider />
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0.5 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="SKU / Código Único"
                  name="sku"
                  value={formData.sku}
                  onChange={handleChange}
                  required
                  disabled={dialogMode === 'edit'}
                  variant="outlined"
                  size="small"
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Nombre del Producto"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  variant="outlined"
                  size="small"
                />
              </Grid>
              <Grid size={12}>
                <TextField
                  fullWidth
                  label="Descripción"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  variant="outlined"
                  size="small"
                  multiline
                  rows={2}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Costo de Compra ($)"
                  name="cost"
                  type="number"
                  value={formData.cost}
                  onChange={handleChange}
                  slotProps={{ htmlInput: { step: '0.01', min: '0' } }}
                  variant="outlined"
                  size="small"
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Precio 1 - Por Defecto ($)"
                  name="price"
                  type="number"
                  value={formData.price}
                  onChange={handleChange}
                  required
                  slotProps={{ htmlInput: { step: '0.01', min: '0' } }}
                  variant="outlined"
                  size="small"
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Precio 2 - Mayor / Especial ($)"
                  name="price_2"
                  type="number"
                  value={formData.price_2}
                  onChange={handleChange}
                  slotProps={{ htmlInput: { step: '0.01', min: '0' } }}
                  variant="outlined"
                  size="small"
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Precio 3 - Distribuidor / VIP ($)"
                  name="price_3"
                  type="number"
                  value={formData.price_3}
                  onChange={handleChange}
                  slotProps={{ htmlInput: { step: '0.01', min: '0' } }}
                  variant="outlined"
                  size="small"
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Mínimo Stock"
                  name="min_stock"
                  type="number"
                  value={formData.min_stock}
                  onChange={handleChange}
                  slotProps={{ htmlInput: { min: '0' } }}
                  variant="outlined"
                  size="small"
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Máximo Stock"
                  name="max_stock"
                  type="number"
                  value={formData.max_stock}
                  onChange={handleChange}
                  slotProps={{ htmlInput: { min: '0' } }}
                  variant="outlined"
                  size="small"
                />
              </Grid>
              <Grid size={12}>
                <TextField
                  fullWidth
                  select
                  label="Unidad de Medida"
                  name="unit_of_measure"
                  value={formData.unit_of_measure}
                  onChange={handleChange}
                  variant="outlined"
                  size="small"
                  slotProps={{ select: { displayEmpty: true } }}
                >
                  <MenuItem value="unid">UND - Unidad</MenuItem>
                  <MenuItem value="kg">KG - Kilogramo</MenuItem>
                  <MenuItem value="gr">GR - Gramo</MenuItem>
                  <MenuItem value="lts">LTS - Litro</MenuItem>
                  <MenuItem value="ml">ML - Mililitro</MenuItem>
                  <MenuItem value="m">M - Metro</MenuItem>
                  <MenuItem value="cja">CJA - Caja</MenuItem>
                  <MenuItem value="paq">PAQ - Paquete</MenuItem>
                  <MenuItem value="sac">SAC - Saco</MenuItem>
                  <MenuItem value="doc">DOC - Docena</MenuItem>
                  <MenuItem value="gal">GAL - Galón</MenuItem>
                  <MenuItem value="blt">BLT - Bulto</MenuItem>
                </TextField>
              </Grid>
              <Grid size={12}>
                <WarehouseLocationSelector
                  value={{
                    default_warehouse_id: formData.default_warehouse_id,
                    default_bin_id: formData.default_bin_id,
                    location_aisle: formData.location_aisle,
                    location_shelf: formData.location_shelf,
                    location_other: formData.location_other,
                  }}
                  onChange={(loc) => setFormData((prev) => ({ ...prev, ...loc }))}
                />
              </Grid>
              <Grid size={12}>
                <Button
                  variant="outlined"
                  component="label"
                  fullWidth
                  sx={{ borderRadius: '8px', textTransform: 'none', height: '40px' }}
                >
                  {formData.image_url ? 'Cambiar Imagen del Producto' : 'Subir Imagen del Producto'}
                  <input
                    type="file"
                    hidden
                    accept="image/*"
                    onChange={handleImageChange}
                  />
                </Button>
                {formData.image_url && (
                  <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center' }}>
                    <img 
                      src={formData.image_url} 
                      alt="Preview" 
                      style={{ maxWidth: '100%', maxHeight: '150px', borderRadius: '8px', objectFit: 'contain', border: '1px solid #ddd' }} 
                    />
                  </Box>
                )}
              </Grid>
            </Grid>
          </DialogContent>
          <Divider />
          <DialogActions sx={{ p: 2.5, gap: 1 }}>
            <Button onClick={handleCloseDialog} color="inherit" sx={{ fontWeight: 600, textTransform: 'none' }}>
              Cancelar
            </Button>
            <Button 
              type="submit" 
              variant="contained" 
              disabled={createMutation.isPending || updateMutation.isPending}
              sx={{ fontWeight: 700, textTransform: 'none', px: 3, borderRadius: '8px' }}
            >
              {createMutation.isPending || updateMutation.isPending ? 'Guardando...' : 'Guardar Producto'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* 6. Delete Confirmation Dialog */}
      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)} sx={{ '& .MuiDialog-paper': { borderRadius: '12px' } }}>
        <DialogTitle sx={{ fontWeight: 800 }}>¿Eliminar Producto?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            ¿Está seguro de que desea eliminar el producto <strong>{productToDelete?.name}</strong>? Esta acción no se puede deshacer.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setDeleteConfirmOpen(false)} color="inherit" sx={{ fontWeight: 600, textTransform: 'none' }}>
            Cancelar
          </Button>
          <Button 
            onClick={handleDeleteConfirm} 
            color="error" 
            variant="contained" 
            disabled={deleteMutation.isPending}
            sx={{ fontWeight: 700, textTransform: 'none' }}
          >
            {deleteMutation.isPending ? 'Eliminando...' : 'Eliminar'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* 7. Snackbar Notification */}
      <Snackbar 
        open={toast.open} 
        autoHideDuration={4000} 
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert 
          onClose={() => setToast(prev => ({ ...prev, open: false }))} 
          severity={toast.severity} 
          variant="filled"
          sx={{ width: '100%', fontWeight: 600, borderRadius: '8px' }}
        >
          {toast.message}
        </Alert>
      </Snackbar>

      {/* Import Initial Stock CSV Dialog */}
      <Dialog 
        open={importOpen} 
        onClose={() => setImportOpen(false)} 
        maxWidth="sm" 
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: '16px' } } }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>Importar Inventario / Cargo Inicial</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3, fontWeight: 500 }}>
            <strong>Flujo recomendado:</strong> 1) Crea primero tus productos con sus precios en el <strong>Catálogo de Productos</strong>. 2) Sube aquí un archivo Excel (<code>.xlsx</code>) indicando <strong>SKU, cantidad y almacén</strong> para registrar su inventario inicial en el Kardex.
          </Typography>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Button
                variant="outlined"
                fullWidth
                startIcon={<TemplateIcon />}
                onClick={handleDownloadTemplate}
                sx={{ borderRadius: '12px', height: '56px', textTransform: 'none', fontWeight: 600 }}
              >
                Descargar Plantilla Excel
              </Button>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Button
                variant="contained"
                component="label"
                fullWidth
                startIcon={<UploadIcon />}
                disabled={importMutation.isPending}
                sx={{ borderRadius: '12px', height: '56px', textTransform: 'none', fontWeight: 600 }}
              >
                {importMutation.isPending ? 'Procesando...' : 'Subir Archivo Excel'}
                <input
                  type="file"
                  hidden
                  accept=".xlsx,.xls,.csv"
                  onChange={handleImportFile}
                />
              </Button>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setImportOpen(false)} color="inherit" sx={{ fontWeight: 600 }}>Cancelar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
