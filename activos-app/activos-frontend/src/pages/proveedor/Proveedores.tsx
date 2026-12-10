import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    listarProveedores,
    crearProveedor,
    modificarProveedor,
    bajaProveedor,
    altaProveedor,
} from '../../assets/services/proveedorService';
import type { Proveedor } from '../../types/proveedor';
import {
    Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow, Paper, Chip,
    Button, IconButton, Tooltip, Dialog, DialogTitle,
    DialogContent, DialogContentText, DialogActions,
    TextField, Alert, Box
} from "@mui/material";
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

export default function Proveedores() {
    const [proveedores, setProveedores] = useState<Proveedor[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Estados del modal de creación / edición
    const [modalAbierto, setModalAbierto] = useState(false);
    const [proveedorEditando, setProveedorEditando] = useState<Proveedor | null>(null);
    const [nombre, setNombre] = useState('');
    const [direccion, setDireccion] = useState('');
    const [telefono, setTelefono] = useState('');
    const [mail, setMail] = useState('');
    const [descripcion, setDescripcion] = useState('');
    const [guardando, setGuardando] = useState(false);
    const [errorForm, setErrorForm] = useState<string | null>(null);

    // Estados del modal de confirmación para baja / alta
    const [proveedorCambioEstado, setProveedorCambioEstado] = useState<Proveedor | null>(null);
    const [procesandoEstado, setProcesandoEstado] = useState(false);
    const [errorEstado, setErrorEstado] = useState<string | null>(null);

    const navigate = useNavigate();

    const handleFilaClick = (idProveedor: number) => {
        navigate(`/proveedor/${idProveedor}`);
    };

    const fetchProveedores = async () => {
        setCargando(true);
        try {
            const respuesta = await listarProveedores();
            if (respuesta.error) {
                setError(respuesta.error);
            } else {
                const dataObtenida = (respuesta as any).proveedores || respuesta.data || [];
                setProveedores(dataObtenida);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Error desconocido");
        } finally {
            setCargando(false);
        }
    };

useEffect(() => {
        fetchProveedores();
    }, []);

    // --- Crear / Editar ---
    const handleAbrirCrear = () => {
        setProveedorEditando(null);
        setNombre('');
        setDireccion('');
        setTelefono('');
        setMail('');
        setDescripcion('');
        setErrorForm(null);
        setModalAbierto(true);
    };

    const handleAbrirEditar = (e: React.MouseEvent, proveedor: Proveedor) => {
        e.stopPropagation();
        setProveedorEditando(proveedor);
        setNombre(proveedor.nombre);
        setDireccion(proveedor.direccion || '');
        setTelefono(proveedor.telefono || '');
        setMail(proveedor.mail || '');
        setDescripcion(proveedor.descripcion || '');
        setErrorForm(null);
        setModalAbierto(true);
    };

    const handleCerrarModal = () => {
        if (guardando) return;
        setModalAbierto(false);
        setProveedorEditando(null);
        setNombre('');
        setDireccion('');
        setTelefono('');
        setMail('');
        setDescripcion('');
        setErrorForm(null);
    };

    const handleGuardarProveedor = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorForm(null);

        if (!nombre.trim()) {
            setErrorForm("El nombre del proveedor es obligatorio");
            return;
        }

        setGuardando(true);
        try {
            const payload = {
                nombre: nombre.trim(),
                direccion: direccion.trim() || null,
                telefono: telefono.trim() || null,
                mail: mail.trim() || null,
                descripcion: descripcion.trim() || null,
            };

            const respuesta = proveedorEditando
                ? await modificarProveedor(proveedorEditando.idProveedor, payload)
                : await crearProveedor(payload);

            if (respuesta.error) {
                setErrorForm(respuesta.error);
            } else {
                handleCerrarModal();
                await fetchProveedores();
            }
        } catch (err) {
            setErrorForm(
                err instanceof Error
                    ? err.message
                    : proveedorEditando
                        ? "No se pudo modificar el proveedor"
                        : "No se pudo crear el proveedor"
            );
        } finally {
            setGuardando(false);
        }
    };

    // --- Baja / Alta lógica ---
    const handleAbrirCambioEstado = (e: React.MouseEvent, proveedor: Proveedor) => {
        e.stopPropagation();
        setErrorEstado(null);
        setProveedorCambioEstado(proveedor);
    };

    const handleCerrarCambioEstado = () => {
        if (procesandoEstado) return;
        setProveedorCambioEstado(null);
        setErrorEstado(null);
    };

    const handleConfirmarCambioEstado = async () => {
        if (!proveedorCambioEstado) return;

        setProcesandoEstado(true);
        setErrorEstado(null);

        const esActivo = proveedorCambioEstado.estado === 'A';
        try {
            const respuesta = esActivo
                ? await bajaProveedor(proveedorCambioEstado.idProveedor)
                : await altaProveedor(proveedorCambioEstado.idProveedor);

            if (respuesta.error) {
                setErrorEstado(respuesta.error);
            } else {
                handleCerrarCambioEstado();
                await fetchProveedores();
            }
        } catch (err) {
            setErrorEstado(
                err instanceof Error
                    ? err.message
                    : esActivo
                        ? "No se pudo dar de baja el proveedor"
                        : "No se pudo reactivar el proveedor"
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

    const estaActivoSeleccionado = proveedorCambioEstado?.estado === 'A';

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
                <h1 style={{ margin: 0 }}>Catálogo de Proveedores</h1>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={handleAbrirCrear}
                >
                    Nuevo Proveedor
                </Button>
            </Box>

            <TableContainer component={Paper} className="shadow-sm border border-gray-100">
                <Table stickyHeader size="small">
                    <TableHead>
                        <TableRow>
                            <TableCell><strong>ID</strong></TableCell>
                            <TableCell><strong>Nombre</strong></TableCell>
                            <TableCell><strong>Teléfono</strong></TableCell>
                            <TableCell><strong>Email</strong></TableCell>
                            <TableCell><strong>Estado</strong></TableCell>
                            <TableCell align="right"><strong>Acciones</strong></TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {cargando ? (
                            <TableRow>
                                <TableCell colSpan={6} align="center" className="py-8">
                                    Cargando proveedores...
                                </TableCell>
                            </TableRow>
                        ) : proveedores.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} align="center" className="py-8 text-gray-500">
                                    No hay proveedores registrados
                                </TableCell>
                            </TableRow>
                        ) : (
                            proveedores.map((proveedor) => {
                                const esActivo = proveedor.estado === 'A';
                                return (
                                    <TableRow
                                        key={proveedor.idProveedor}
                                        hover
                                        onClick={() => handleFilaClick(proveedor.idProveedor)}
                                        style={{ cursor: 'pointer' }}
                                    >
                                        <TableCell>{proveedor.idProveedor}</TableCell>
                                        <TableCell className="font-medium text-gray-900">
                                            {proveedor.nombre}
                                        </TableCell>
                                        <TableCell className="text-gray-600">
                                            {proveedor.telefono || "-"}
                                        </TableCell>
                                        <TableCell className="text-gray-600">
                                            {proveedor.mail || "-"}
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                label={esActivo ? 'Activo' : 'Inactivo'}
                                                color={esActivo ? 'success' : 'default'}
                                                size="small"
                                                variant={esActivo ? 'filled' : 'outlined'}
                                            />
                                        </TableCell>
                                        <TableCell align="right" className="whitespace-nowrap">
                                            <Tooltip title="Editar proveedor">
                                                <IconButton
                                                    size="small"
                                                    color="primary"
                                                    onClick={(e) => handleAbrirEditar(e, proveedor)}
                                                >
                                                    <EditIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>

                                            {esActivo ? (
                                                <Tooltip title="Dar de baja">
                                                    <IconButton
                                                        size="small"
                                                        color="error"
                                                        onClick={(e) => handleAbrirCambioEstado(e, proveedor)}
                                                    >
                                                        <BlockIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            ) : (
                                                <Tooltip title="Dar de alta">
                                                    <IconButton
                                                        size="small"
                                                        color="success"
                                                        onClick={(e) => handleAbrirCambioEstado(e, proveedor)}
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
                <form onSubmit={handleGuardarProveedor}>
                    <DialogTitle>
                        {proveedorEditando
                            ? `Editar Proveedor #${proveedorEditando.idProveedor}`
                            : "Nuevo Proveedor"}
                    </DialogTitle>
                    <DialogContent className="space-y-4 !pt-2">
                        {errorForm && <Alert severity="error">{errorForm}</Alert>}

                        <TextField
                            label="Nombre"
                            fullWidth
                            required
                            autoFocus
                            value={nombre}
                            onChange={(e) => setNombre(e.target.value)}
                            placeholder="Ej: TechStore Arg"
                        />

                        <TextField
                            label="Dirección"
                            fullWidth
                            value={direccion}
                            onChange={(e) => setDireccion(e.target.value)}
                            placeholder="Ej: Av. Mate de Luna 850"
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <TextField
                                label="Teléfono"
                                fullWidth
                                value={telefono}
                                onChange={(e) => setTelefono(e.target.value)}
                                placeholder="Ej: 381-4567890"
                            />
                            <TextField
                                label="Email"
                                type="email"
                                fullWidth
                                value={mail}
                                onChange={(e) => setMail(e.target.value)}
                                placeholder="Ej: ventas@proveedor.com"
                            />
                        </div>

                        <TextField
                            label="Descripción"
                            fullWidth
                            multiline
                            rows={2}
                            value={descripcion}
                            onChange={(e) => setDescripcion(e.target.value)}
                            placeholder="Ej: Venta de hardware y servicio técnico"
                        />
                    </DialogContent>
                    <DialogActions className="px-6 pb-4">
                        <Button onClick={handleCerrarModal} disabled={guardando}>
                            Cancelar
                        </Button>
                        <Button type="submit" variant="contained" disabled={guardando}>
                            {guardando
                                ? "Guardando..."
                                : proveedorEditando
                                    ? "Guardar Cambios"
                                    : "Guardar"}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>

            {/* Modal de Confirmación de Baja / Alta */}
            <Dialog
                open={Boolean(proveedorCambioEstado)}
                onClose={handleCerrarCambioEstado}
                fullWidth
                maxWidth="xs"
            >
                <DialogTitle>
                    {estaActivoSeleccionado ? "Dar de baja proveedor" : "Reactivar proveedor"}
                </DialogTitle>
                <DialogContent className="space-y-3">
                    {errorEstado && <Alert severity="error">{errorEstado}</Alert>}
                    <DialogContentText>
                        {estaActivoSeleccionado
                            ? `¿Seguro que deseas dar de baja al proveedor "${proveedorCambioEstado?.nombre}"? No podrá seleccionarse en nuevas facturas ni mantenimientos.`
                            : `¿Deseas volver a dar de alta al proveedor "${proveedorCambioEstado?.nombre}"?`}
                    </DialogContentText>
                </DialogContent>
                <DialogActions className="px-6 pb-4">
                    <Button onClick={handleCerrarCambioEstado} disabled={procesandoEstado}>
                        Cancelar
                    </Button>
                    <Button
                        onClick={handleConfirmarCambioEstado}
                        variant="contained"
                        color={estaActivoSeleccionado ? "error" : "success"}
                        disabled={procesandoEstado}
                    >
                        {procesandoEstado
                            ? "Procesando..."
                            : estaActivoSeleccionado
                                ? "Dar de baja"
                                : "Dar de alta"}
                    </Button>
                </DialogActions>
            </Dialog>
        </div>
    );
}