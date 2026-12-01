import { useState } from 'react';
import {
  Box,
  Grid,
  TextField,
  MenuItem,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
} from '@mui/material';
import { AddCircleOutlineRounded as AddIcon } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/axiosConfig';

export interface WarehouseLocationValue {
  default_warehouse_id: number | null;
  default_bin_id: number | null;
  location_aisle: string;
  location_shelf: string;
  location_other: string;
}

interface WarehouseLocationSelectorProps {
  value: WarehouseLocationValue;
  onChange: (next: WarehouseLocationValue) => void;
  title?: string;
}

export default function WarehouseLocationSelector({
  value,
  onChange,
  title = 'Almacén y Ubicación Detallada',
}: WarehouseLocationSelectorProps) {
  const queryClient = useQueryClient();
  const [openWhDialog, setOpenWhDialog] = useState(false);
  const [newWhName, setNewWhName] = useState('');
  const [newWhAddr, setNewWhAddr] = useState('');

  const [openBinDialog, setOpenBinDialog] = useState(false);
  const [newBin, setNewBin] = useState({ aisle: '', shelf: '', level_or_other: '', code: '' });

  const { data: warehouses = [] } = useQuery<any[]>({
    queryKey: ['warehouses'],
    queryFn: async () => (await api.get('/inventory/warehouses')).data,
  });

  const selectedWh = warehouses.find((w: any) => w.id === Number(value.default_warehouse_id));
  const bins: any[] = selectedWh?.bins || [];

  const createWhMutation = useMutation({
    mutationFn: (data: any) => api.post('/inventory/warehouses', data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
      onChange({
        ...value,
        default_warehouse_id: res.data.id,
        default_bin_id: null,
      });
      setOpenWhDialog(false);
      setNewWhName('');
      setNewWhAddr('');
    },
  });

  const createBinMutation = useMutation({
    mutationFn: (data: any) => api.post('/inventory/bins', data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
      onChange({
        ...value,
        default_bin_id: res.data.id,
        location_aisle: res.data.aisle || value.location_aisle,
        location_shelf: res.data.shelf || value.location_shelf,
        location_other: res.data.level_or_other || value.location_other,
      });
      setOpenBinDialog(false);
      setNewBin({ aisle: '', shelf: '', level_or_other: '', code: '' });
    },
  });

  return (
    <Box
      sx={{
        p: 2,
        borderRadius: 2.5,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'action.hover',
      }}
    >
      <Typography variant="caption" sx={{ fontWeight: 800, color: 'primary.main', display: 'block', mb: 1.5, textTransform: 'uppercase' }}>
        {title}
      </Typography>
      <Grid container spacing={1.5}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Almacén"
              value={value.default_warehouse_id ?? ''}
              onChange={(e) => {
                const whId = e.target.value ? Number(e.target.value) : null;
                onChange({ ...value, default_warehouse_id: whId, default_bin_id: null });
              }}
            >
              <MenuItem value="">Sin almacén asignado</MenuItem>
              {warehouses.map((w: any) => (
                <MenuItem key={w.id} value={w.id}>
                  {w.name}
                </MenuItem>
              ))}
            </TextField>
            <Tooltip title="Crear nuevo almacén">
              <IconButton size="small" color="primary" onClick={() => setOpenWhDialog(true)}>
                <AddIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </Grid>

        <Grid size={{ xs: 12, sm: 6 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Ubicación guardada"
              disabled={!value.default_warehouse_id}
              value={value.default_bin_id ?? ''}
              onChange={(e) => {
                const binId = e.target.value ? Number(e.target.value) : null;
                const found = bins.find((b: any) => b.id === binId);
                onChange({
                  ...value,
                  default_bin_id: binId,
                  location_aisle: found?.aisle || value.location_aisle,
                  location_shelf: found?.shelf || value.location_shelf,
                  location_other: found?.level_or_other || value.location_other,
                });
              }}
            >
              <MenuItem value="">Personalizada / Manual</MenuItem>
              {bins.map((b: any) => (
                <MenuItem key={b.id} value={b.id}>
                  {b.code}
                </MenuItem>
              ))}
            </TextField>
            <Tooltip title="Crear ubicación (Pasillo / Estante / Otro) en este almacén">
              <span>
                <IconButton
                  size="small"
                  color="primary"
                  disabled={!value.default_warehouse_id}
                  onClick={() => setOpenBinDialog(true)}
                >
                  <AddIcon />
                </IconButton>
              </span>
            </Tooltip>
          </Box>
        </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <TextField
            fullWidth
            size="small"
            label="Pasillo"
            placeholder="Ej. A, P-1"
            value={value.location_aisle || ''}
            onChange={(e) => onChange({ ...value, location_aisle: e.target.value })}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <TextField
            fullWidth
            size="small"
            label="Estante / Rack"
            placeholder="Ej. E-2, Rack 4"
            value={value.location_shelf || ''}
            onChange={(e) => onChange({ ...value, location_shelf: e.target.value })}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <TextField
            fullWidth
            size="small"
            label="Otro (Nivel / Gaveta)"
            placeholder="Ej. Nivel 3, Gaveta B"
            value={value.location_other || ''}
            onChange={(e) => onChange({ ...value, location_other: e.target.value })}
          />
        </Grid>
      </Grid>

      <Dialog open={openWhDialog} onClose={() => setOpenWhDialog(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Crear Nuevo Almacén</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          <TextField
            label="Nombre del Almacén *"
            fullWidth
            size="small"
            value={newWhName}
            onChange={(e) => setNewWhName(e.target.value)}
            autoFocus
          />
          <TextField
            label="Dirección / Referencia"
            fullWidth
            size="small"
            value={newWhAddr}
            onChange={(e) => setNewWhAddr(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOpenWhDialog(false)} color="inherit">Cancelar</Button>
          <Button
            variant="contained"
            disabled={!newWhName.trim() || createWhMutation.isPending}
            onClick={() => createWhMutation.mutate({ name: newWhName.trim(), address: newWhAddr.trim() || null })}
          >
            Guardar Almacén
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={openBinDialog} onClose={() => setOpenBinDialog(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Nueva Ubicación — {selectedWh?.name}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          <TextField
            label="Pasillo"
            placeholder="Ej. A, Pasillo 1"
            fullWidth
            size="small"
            value={newBin.aisle}
            onChange={(e) => setNewBin({ ...newBin, aisle: e.target.value })}
            autoFocus
          />
          <TextField
            label="Estante / Rack"
            placeholder="Ej. 2, Estante B"
            fullWidth
            size="small"
            value={newBin.shelf}
            onChange={(e) => setNewBin({ ...newBin, shelf: e.target.value })}
          />
          <TextField
            label="Otro (Nivel / Gaveta / Zona)"
            placeholder="Ej. Nivel 3, Gaveta 5"
            fullWidth
            size="small"
            value={newBin.level_or_other}
            onChange={(e) => setNewBin({ ...newBin, level_or_other: e.target.value })}
          />
          <TextField
            label="Código Corto (Opcional)"
            placeholder="Se genera automático si se deja vacío"
            fullWidth
            size="small"
            value={newBin.code}
            onChange={(e) => setNewBin({ ...newBin, code: e.target.value.toUpperCase() })}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOpenBinDialog(false)} color="inherit">Cancelar</Button>
          <Button
            variant="contained"
            disabled={(!newBin.aisle && !newBin.shelf && !newBin.level_or_other && !newBin.code) || createBinMutation.isPending}
            onClick={() =>
              createBinMutation.mutate({
                warehouse_id: Number(value.default_warehouse_id),
                aisle: newBin.aisle.trim() || null,
                shelf: newBin.shelf.trim() || null,
                level_or_other: newBin.level_or_other.trim() || null,
                code: newBin.code.trim() || null,
              })
            }
          >
            Crear Ubicación
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

