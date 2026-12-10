import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    listarFacturas,
    crearFactura,
    modificarFactura,
    bajaFactura,
    altaFactura,
} from '../../assets/services/facturaService';
import { listarProveedores } from '../../assets/services/proveedorService';
import type { Factura } from '../../types/factura';
import type { Proveedor } from '../../types/proveedor';
import {
    Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow, Paper, Chip,
    Button, IconButton, Tooltip, Dialog, DialogTitle,
    DialogContent, DialogContentText, DialogActions,
    TextField, MenuItem, Alert, Box
} from "@mui/material";
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import Autocompletar from '@/components/Autocompletar';

const MONEDAS_BASE = ['ARS', 'USD', 'EUR'];

const hoyISO = () => new Date().toISOString().slice(0, 10);

const extraerFechaInput = (fechaStr?: string | null) => {
    if (!fechaStr) return hoyISO();
    return fechaStr.slice(0, 10);
};

export default function Facturas() {
    const [facturas, setFacturas] = useState<Factura[]>([]);
    const [proveedores, setProveedores] = useState<Proveedor[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Estados del modal de creación / edición
    const [modalAbierto, setModalAbierto] = useState(false);
    const [facturaEditando, setFacturaEditando] = useState<Factura | null>(null);
    const [idProveedorSel, setIdProveedorSel] = useState<string>('');
    const [numero, setNumero] = useState('');
    const [fecha, setFecha] = useState(hoyISO());
    const [monto, setMonto] = useState('');
    const [moneda, setMoneda] = useState('ARS');
    const [ruta, setRuta] = useState('');
    const [guardando, setGuardando] = useState(false);
    const [errorForm, setErrorForm] = useState<string | null>(null);

    // Estados del modal de confirmación para baja / alta
    const [facturaCambioEstado, setFacturaCambioEstado] = useState<Factura | null>(null);
    const [procesandoEstado, setProcesandoEstado] = useState(false);
    const [errorEstado, setErrorEstado] = useState<string | null>(null);

    const navigate = useNavigate();

    const handleFilaClick = (idFactura: number) => {
        navigate(`/factura/${idFactura}`);
    };

    const fetchDatos = async () => {
        setCargando(true);
        try {
            const [resFacturas, resProveedores] = await Promise.all([
                listarFacturas(),
                listarProveedores(),
            ]);

            if (resFacturas.error) {
                setError(resFacturas.error);
            } else {
                const dataFacturas = (resFacturas as any).facturas || resFacturas.data || [];
                setFacturas(dataFacturas);
            }

            if (!resProveedores.error) {
                const dataProveedores = (resProveedores as any).proveedores || resProveedores.data || [];
                setProveedores(dataProveedores);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Error desconocido");
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        fetchDatos();
    }, []);

    // Solo proveedores activos (más el proveedor actual si estamos editando uno ya inactivo)
    const proveedoresDisponibles = proveedores.filter(
        (p) => p.estado === 'A' || p.idProveedor === facturaEditando?.idProveedor
    );

    const monedasOpciones = MONEDAS_BASE.includes(moneda)
        ? MONEDAS_BASE
        : [...MONEDAS_BASE, moneda];

    // --- Crear / Editar ---
    const handleAbrirCrear = () => {
        setFacturaEditando(null);
        setIdProveedorSel('');
        setNumero('');
        setFecha(hoyISO());
        setMonto('');
        setMoneda('ARS');
        setRuta('');
        setErrorForm(null);
        setModalAbierto(true);
    };

    const handleAbrirEditar = (e: React.MouseEvent, factura: Factura) => {
        e.stopPropagation();
        setFacturaEditando(factura);
        setIdProveedorSel(factura.idProveedor !== null ? String(factura.idProveedor) : '');
        setNumero(factura.numero || '');
        setFecha(extraerFechaInput(factura.fecha));
        setMonto(String(factura.monto ?? ''));
        setMoneda(factura.moneda || 'ARS');
        setRuta(factura.ruta || '');
        setErrorForm(null);
        setModalAbierto(true);
    };

    const handleCerrarModal = () => {
        if (guardando) return;
        setModalAbierto(false);
        setFacturaEditando(null);
        setIdProveedorSel('');
        setNumero('');
        setFecha(hoyISO());
        setMonto('');
        setMoneda('ARS');
        setRuta('');
        setErrorForm(null);
    };

    const handleGuardarFactura = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorForm(null);

        const montoNum = parseFloat(monto);
        if (!fecha) {
            setErrorForm("La fecha de la factura es obligatoria");
            return;
        }
        if (isNaN(montoNum) || montoNum <= 0) {
            setErrorForm("El monto debe ser un número mayor a 0");
            return;
        }
        if (!moneda.trim()) {
            setErrorForm("La moneda es obligatoria");
            return;
        }

        setGuardando(true);
        try {
            const payload = {
                idProveedor: idProveedorSel ? parseInt(idProveedorSel, 10) : null,
                fecha,
                monto: montoNum,
                moneda: moneda.trim().toUpperCase(),
                numero: numero.trim() || null,
                ruta: ruta.trim() || null,
            };

            const respuesta = facturaEditando
                ? await modificarFactura(facturaEditando.idFactura, payload)
                : await crearFactura(payload);

            if (respuesta.error) {
                setErrorForm(respuesta.error);
            } else {
                handleCerrarModal();
                await fetchDatos();
            }
        } catch (err) {
            setErrorForm(
                err instanceof Error
                    ? err.message
                    : facturaEditando
                        ? "No se pudo modificar la factura"
                        : "No se pudo registrar la factura"
            );
        } finally {
            setGuardando(false);
        }
    };

    // --- Baja / Alta lógica ---
    const handleAbrirCambioEstado = (e: React.MouseEvent, factura: Factura) => {
        e.stopPropagation();
        setErrorEstado(null);
        setFacturaCambioEstado(factura);
    };

    const handleCerrarCambioEstado = () => {
        if (procesandoEstado) return;
        setFacturaCambioEstado(null);
        setErrorEstado(null);
    };

    const handleConfirmarCambioEstado = async () => {
        if (!facturaCambioEstado) return;

        setProcesandoEstado(true);
        setErrorEstado(null);

        const esVigente = facturaCambioEstado.estado === 'A';
        try {
            const respuesta = esVigente
                ? await bajaFactura(facturaCambioEstado.idFactura)
                : await altaFactura(facturaCambioEstado.idFactura);

            if (respuesta.error) {
                setErrorEstado(respuesta.error);
            } else {
                handleCerrarCambioEstado();
                await fetchDatos();
            }
        } catch (err) {
            setErrorEstado(
                err instanceof Error
                    ? err.message
                    : esVigente
                        ? "No se pudo anular la factura"
                        : "No se pudo reactivar la factura"
            );
        } finally {
            setProcesandoEstado(false);
        }
    };

    if (error) return (
        <div className="p-6 text-center text-red-500 font-bold">
            Error: {error}
        </div>
    );

    const estaVigenteSeleccionada = facturaCambioEstado?.estado === 'A';

    return (
        <div className="p-6 space-y-6">
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 2,
                    mb: 3,
                }}
            >
                <h1 style={{ margin: 0 }}>Catálogo de Facturas</h1>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={handleAbrirCrear}
                >
                    Nueva Factura
                </Button>
            </Box>

            <TableContainer component={Paper} className="shadow-sm border border-gray-100">
                <Table stickyHeader size="small">
                    <TableHead>
                        <TableRow>
                            <TableCell><strong>ID</strong></TableCell>
                            <TableCell><strong>Nro. Comprobante</strong></TableCell>
                            <TableCell><strong>Fecha</strong></TableCell>
                            <TableCell><strong>Proveedor</strong></TableCell>
                            <TableCell><strong>Monto Total</strong></TableCell>
                            <TableCell><strong>Estado</strong></TableCell>
                            <TableCell align="right"><strong>Acciones</strong></TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {cargando ? (
                            <TableRow>
                                <TableCell colSpan={7} align="center" className="py-8">
                                    Cargando comprobantes...
                                </TableCell>
                            </TableRow>
                        ) : facturas.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} align="center" className="py-8 text-gray-500">
                                    No hay facturas registradas
                                </TableCell>
                            </TableRow>
                        ) : (
                            facturas.map((factura) => {
                                const esVigente = factura.estado === 'A';
                                return (
                                    <TableRow
                                        key={factura.idFactura}
                                        hover
                                        onClick={() => handleFilaClick(factura.idFactura)}
                                        style={{ cursor: 'pointer' }}
                                    >
                                        <TableCell>{factura.idFactura}</TableCell>
                                        <TableCell className="font-medium text-gray-900">
                                            {factura.numero || "-"}
                                        </TableCell>
                                        <TableCell className="text-gray-600">
                                            {new Date(factura.fecha).toLocaleDateString('es-AR')}
                                        </TableCell>
                                        <TableCell className="text-gray-600">
                                            {factura.nombreProveedor || "Proveedor no asignado"}
                                        </TableCell>
                                        <TableCell className="text-gray-900 font-medium">
                                            {factura.moneda}{' '}
                                            {Number(factura.monto).toLocaleString('es-AR', {
                                                minimumFractionDigits: 2,
                                            })}
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                label={esVigente ? 'Vigente' : 'Anulada'}
                                                color={esVigente ? 'success' : 'error'}
                                                size="small"
                                                variant={esVigente ? 'filled' : 'outlined'}
                                            />
                                        </TableCell>
                                        <TableCell align="right" className="whitespace-nowrap">
                                            <Tooltip title="Editar factura">
                                                <IconButton
                                                    size="small"
                                                    color="primary"
                                                    onClick={(e) => handleAbrirEditar(e, factura)}
                                                >
                                                    <EditIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>

                                            {esVigente ? (
                                                <Tooltip title="Anular factura">
                                                    <IconButton
                                                        size="small"
                                                        color="error"
                                                        onClick={(e) => handleAbrirCambioEstado(e, factura)}
                                                    >
                                                        <BlockIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            ) : (
                                                <Tooltip title="Reactivar factura">
                                                    <IconButton
                                                        size="small"
                                                        color="success"
                                                        onClick={(e) => handleAbrirCambioEstado(e, factura)}
                                                    >
                                                        <CheckCircleIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            {/* Modal de Crear / Editar */}
            <Dialog open={modalAbierto} onClose={handleCerrarModal} fullWidth maxWidth="sm">
                <form onSubmit={handleGuardarFactura}>
                    <DialogTitle>
                        {facturaEditando
                            ? `Editar Factura #${facturaEditando.idFactura}`
                            : "Nueva Factura"}
                    </DialogTitle>
                    <DialogContent className="space-y-4 !pt-2">
                        {errorForm && <Alert severity="error">{errorForm}</Alert>}

                        <Autocompletar
                            label="Proveedor"
                            opciones={proveedoresDisponibles.map(t => ({
                                id: t.idProveedor,
                                nombre: t.nombre
                            }))}
                            value={parseInt(idProveedorSel)}
                            onChange={(valor) => setIdProveedorSel(String(valor))}
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <TextField
                                label="Número de Comprobante"
                                fullWidth
                                value={numero}
                                onChange={(e) => setNumero(e.target.value)}
                                placeholder="Ej: FC-A-0001-00001234"
                            />
                            <TextField
                                label="Fecha"
                                type="date"
                                fullWidth
                                required
                                value={fecha}
                                onChange={(e) => setFecha(e.target.value)}
                                slotProps={{ inputLabel: { shrink: true } }}
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <TextField
                                label="Monto Total"
                                type="number"
                                fullWidth
                                required
                                value={monto}
                                onChange={(e) => setMonto(e.target.value)}
                                slotProps={{ htmlInput: { step: "1000", min: "0" } }}
                                placeholder="Ej: 150000.00"
                            />
                            <TextField
                                select
                                label="Moneda"
                                fullWidth
                                required
                                value={moneda}
                                onChange={(e) => setMoneda(e.target.value)}
                            >
                                {monedasOpciones.map((m) => (
                                    <MenuItem key={m} value={m}>
                                        {m}
                                    </MenuItem>
                                ))}
                            </TextField>
                        </div>

                        <TextField
                            label="Ruta / URL del Comprobante (opcional)"
                            fullWidth
                            value={ruta}
                            onChange={(e) => setRuta(e.target.value)}
                            placeholder="Ej: /comprobantes/fc_0001.pdf"
                        />
                    </DialogContent>
                    <DialogActions className="px-6 pb-4">
                        <Button onClick={handleCerrarModal} disabled={guardando}>
                            Cancelar
                        </Button>
                        <Button type="submit" variant="contained" disabled={guardando}>
                            {guardando
                                ? "Guardando..."
                                : facturaEditando
                                    ? "Guardar Cambios"
                                    : "Guardar"}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>

            {/* Modal de Confirmación de Baja / Alta */}
            <Dialog
                open={Boolean(facturaCambioEstado)}
                onClose={handleCerrarCambioEstado}
                fullWidth
                maxWidth="xs"
            >
                <DialogTitle>
                    {estaVigenteSeleccionada ? "Anular factura" : "Reactivar factura"}
                </DialogTitle>
                <DialogContent className="space-y-3">
                    {errorEstado && <Alert severity="error">{errorEstado}</Alert>}
                    <DialogContentText>
                        {estaVigenteSeleccionada
                            ? `¿Seguro que deseas anular la factura "${facturaCambioEstado?.numero || `#${facturaCambioEstado?.idFactura}`}"? Solo será posible si no tiene activos vigentes vinculados.`
                            : `¿Deseas volver a habilitar la factura "${facturaCambioEstado?.numero || `#${facturaCambioEstado?.idFactura}`}"?`}
                    </DialogContentText>
                </DialogContent>
                <DialogActions className="px-6 pb-4">
                    <Button onClick={handleCerrarCambioEstado} disabled={procesandoEstado}>
                        Cancelar
                    </Button>
                    <Button
                        onClick={handleConfirmarCambioEstado}
                        variant="contained"
                        color={estaVigenteSeleccionada ? "error" : "success"}
                        disabled={procesandoEstado}
                    >
                        {procesandoEstado
                            ? "Procesando..."
                            : estaVigenteSeleccionada
                                ? "Anular"
                                : "Reactivar"}
                    </Button>
                </DialogActions>
            </Dialog>
        </div>
    );
}