import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    listarUbicaciones,
    crearUbicacion,
    modificarUbicacion,
    bajaUbicacion,
    altaUbicacion,
} from '../assets/services/ubicacionService';
import type { Ubicacion } from '../types/ubicacion';
import {
    Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow, Paper, Chip,
    Button, IconButton, Tooltip, Dialog, DialogTitle,
    DialogContent, DialogContentText, DialogActions,
    TextField, MenuItem, Alert,
    Box
} from "@mui/material";
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import type { FiltrosActivosAvanzado } from '@/types/filtrosActivosAvanzado';

export default function Ubicaciones() {
    const [ubicaciones, setUbicaciones] = useState<Ubicacion[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Estados del modal de creación / edición
    const [modalAbierto, setModalAbierto] = useState(false);
    const [ubicacionEditando, setUbicacionEditando] = useState<Ubicacion | null>(null);
    const [nombre, setNombre] = useState('');
    const [descripcion, setDescripcion] = useState('');
    const [idPadreSeleccionado, setIdPadreSeleccionado] = useState<string>('');
    const [guardando, setGuardando] = useState(false);
    const [errorForm, setErrorForm] = useState<string | null>(null);

    // Estados del modal de confirmación para baja / alta
    const [ubicacionCambioEstado, setUbicacionCambioEstado] = useState<Ubicacion | null>(null);
    const [procesandoEstado, setProcesandoEstado] = useState(false);
    const [errorEstado, setErrorEstado] = useState<string | null>(null);

    const navigate = useNavigate();

    const handleFilaClick = (idUbicacion: number) => {
        //navigate(`/activos?idUbicacion=${idUbicacion}`);
        const filtros: FiltrosActivosAvanzado = {
                    idUbicacion: idUbicacion
                };
        
                navigate("/activos", {
                    state: { filtros }
                });
    };

    const fetchUbicaciones = async () => {
        setCargando(true);
        try {
            const respuesta = await listarUbicaciones();
            if (respuesta.error) {
                setError(respuesta.error);
            } else {
                const dataObtenida = (respuesta as any).ubicaciones || respuesta.data || [];
                setUbicaciones(dataObtenida);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Error desconocido");
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        fetchUbicaciones();
    }, []);

    // Opciones válidas para el selector de Ubicación Padre
    const posiblesPadres = ubicaciones.filter(
        (u) =>
            u.idUbicacion !== ubicacionEditando?.idUbicacion &&
            (u.estado === 'A' || u.idUbicacion === ubicacionEditando?.idUbicacionPadre)
    );

    // --- Crear / Editar ---
    const handleAbrirCrear = () => {
        setUbicacionEditando(null);
        setNombre('');
        setDescripcion('');
        setIdPadreSeleccionado('');
        setErrorForm(null);
        setModalAbierto(true);
    };

    const handleAbrirEditar = (e: React.MouseEvent, ubicacion: Ubicacion) => {
        e.stopPropagation();
        setUbicacionEditando(ubicacion);
        setNombre(ubicacion.nombre);
        setDescripcion(ubicacion.descripcion || '');
        setIdPadreSeleccionado(
            ubicacion.idUbicacionPadre !== null ? String(ubicacion.idUbicacionPadre) : ''
        );
        setErrorForm(null);
        setModalAbierto(true);
    };

    const handleCerrarModal = () => {
        if (guardando) return;
        setModalAbierto(false);
        setUbicacionEditando(null);
        setNombre('');
        setDescripcion('');
        setIdPadreSeleccionado('');
        setErrorForm(null);
    };

    const handleGuardarUbicacion = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorForm(null);

        if (!nombre.trim()) {
            setErrorForm("El nombre de la ubicación es obligatorio");
            return;
        }

        setGuardando(true);
        try {
            const payload = {
                idUbicacionPadre: idPadreSeleccionado ? parseInt(idPadreSeleccionado, 10) : null,
                nombre: nombre.trim(),
                descripcion: descripcion.trim() || null,
            };

            const respuesta = ubicacionEditando
                ? await modificarUbicacion(ubicacionEditando.idUbicacion, payload)
                : await crearUbicacion(payload);

            if (respuesta.error) {
                setErrorForm(respuesta.error);
            } else {
                handleCerrarModal();
                await fetchUbicaciones();
            }
        } catch (err) {
            setErrorForm(
                err instanceof Error
                    ? err.message
                    : ubicacionEditando
                        ? "No se pudo modificar la ubicación"
                        : "No se pudo crear la ubicación"
            );
        } finally {
            setGuardando(false);
        }
    };

    // --- Baja / Alta lógica ---
    const handleAbrirCambioEstado = (e: React.MouseEvent, ubicacion: Ubicacion) => {
        e.stopPropagation();
        setErrorEstado(null);
        setUbicacionCambioEstado(ubicacion);
    };

    const handleCerrarCambioEstado = () => {
        if (procesandoEstado) return;
        setUbicacionCambioEstado(null);
        setErrorEstado(null);
    };

    const handleConfirmarCambioEstado = async () => {
        if (!ubicacionCambioEstado) return;

        setProcesandoEstado(true);
        setErrorEstado(null);

        const esActiva = ubicacionCambioEstado.estado === 'A';
        try {
            const respuesta = esActiva
                ? await bajaUbicacion(ubicacionCambioEstado.idUbicacion)
                : await altaUbicacion(ubicacionCambioEstado.idUbicacion);

            if (respuesta.error) {
                setErrorEstado(respuesta.error);
            } else {
                handleCerrarCambioEstado();
                await fetchUbicaciones();
            }
        } catch (err) {
            setErrorEstado(
                err instanceof Error
                    ? err.message
                    : esActiva
                        ? "No se pudo dar de baja la ubicación"
                        : "No se pudo reactivar la ubicación"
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

    const estaActivaSeleccionada = ubicacionCambioEstado?.estado === 'A';

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold text-gray-800">Catálogo de Ubicaciones</h1>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={handleAbrirCrear}
                >
                    Nueva Ubicación
                </Button>
            </div>

            <TableContainer component={Paper} className="shadow-sm border border-gray-100">
                <Table stickyHeader size="small">
                    <TableHead>
                        <TableRow>
                            <TableCell><strong>ID</strong></TableCell>
                            <TableCell><strong>Nombre</strong></TableCell>
                            <TableCell><strong>Ubicación Padre</strong></TableCell>
                            <TableCell><strong>Descripción</strong></TableCell>
                            <TableCell><strong>Estado</strong></TableCell>
                            <TableCell align="right"><strong>Acciones</strong></TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {cargando ? (
                            <TableRow>
                                <TableCell colSpan={6} align="center" className="py-8">
                                    Cargando ubicaciones...
                                </TableCell>
                            </TableRow>
                        ) : ubicaciones.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} align="center" className="py-8 text-gray-500">
                                    No hay ubicaciones registradas
                                </TableCell>
                            </TableRow>
                        ) : (
                            ubicaciones.map((ubicacion) => {
                                const esActiva = ubicacion.estado === 'A';
                                return (
                                    <TableRow
                                        key={ubicacion.idUbicacion}
                                        hover
                                        onClick={() => handleFilaClick(ubicacion.idUbicacion)}
                                        style={{ cursor: 'pointer' }}
                                    >
                                        <TableCell>{ubicacion.idUbicacion}</TableCell>
                                        <TableCell className="font-medium text-gray-900">
                                            {ubicacion.nombre}
                                        </TableCell>
                                        <TableCell className="text-gray-600">
                                            {ubicacion.nombreUbicacionPadre || (
                                                <span className="text-gray-400 italic">Raíz</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-gray-600">
                                            {ubicacion.descripcion || "-"}
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                label={esActiva ? 'Activo' : 'Inactivo'}
                                                color={esActiva ? 'success' : 'default'}
                                                size="small"
                                                variant={esActiva ? 'filled' : 'outlined'}
                                            />
                                        </TableCell>
                                        <TableCell align="right" className="whitespace-nowrap">
                                            <Tooltip title="Editar ubicación">
                                                <IconButton
                                                    size="small"
                                                    color="primary"
                                                    onClick={(e) => handleAbrirEditar(e, ubicacion)}
                                                >
                                                    <EditIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>

                                            {esActiva ? (
                                                <Tooltip title="Dar de baja">
                                                    <IconButton
                                                        size="small"
                                                        color="error"
                                                        onClick={(e) => handleAbrirCambioEstado(e, ubicacion)}
                                                    >
                                                        <BlockIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            ) : (
                                                <Tooltip title="Dar de alta">
                                                    <IconButton
                                                        size="small"
                                                        color="success"
                                                        onClick={(e) => handleAbrirCambioEstado(e, ubicacion)}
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
                <form onSubmit={handleGuardarUbicacion}>
                    <DialogTitle>
                        {ubicacionEditando
                            ? `Editar Ubicación #${ubicacionEditando.idUbicacion}`
                            : "Nueva Ubicación"}
                    </DialogTitle>
                    <DialogContent className="space-y-4 !pt-2">
                        {errorForm && <Alert severity="error">{errorForm}</Alert>}
                        <Box sx={{m:1}}>
                        
                        <TextField
                            label="Nombre"
                            fullWidth
                            required
                            autoFocus
                            value={nombre}
                            onChange={(e) => setNombre(e.target.value)}
                            placeholder="Ej: Rack 3"
                        />

                        <TextField
                            select
                            label="Ubicación Padre (opcional)"
                            fullWidth
                            value={idPadreSeleccionado}
                            onChange={(e) => setIdPadreSeleccionado(e.target.value)}
                            helperText="Déjalo vacío si es una sede o edificio principal"
                            sx={{mt:1}}
                        >
                            <MenuItem value="">
                                <em>Ninguna (Ubicación raíz)</em>
                            </MenuItem>
                            {posiblesPadres.map((padre) => (
                                <MenuItem key={padre.idUbicacion} value={String(padre.idUbicacion)}>
                                    {padre.nombre}
                                    {padre.nombreUbicacionPadre
                                        ? ` (${padre.nombreUbicacionPadre})`
                                        : ''}
                                </MenuItem>
                            ))}
                        </TextField>

                        <TextField
                            label="Descripción"
                            fullWidth
                            multiline
                            rows={2}
                            value={descripcion}
                            onChange={(e) => setDescripcion(e.target.value)}
                            placeholder="Ej: Rack de switches en primer piso"
                            sx={{mt:1}}
                        />
                        </Box>

                    </DialogContent>
                    <DialogActions className="px-6 pb-4">
                        <Button onClick={handleCerrarModal} disabled={guardando}>
                            Cancelar
                        </Button>
                        <Button type="submit" variant="contained" disabled={guardando}>
                            {guardando
                                ? "Guardando..."
                                : ubicacionEditando
                                    ? "Guardar Cambios"
                                    : "Guardar"}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>

            {/* Modal de Confirmación de Baja / Alta */}
            <Dialog
                open={Boolean(ubicacionCambioEstado)}
                onClose={handleCerrarCambioEstado}
                fullWidth
                maxWidth="xs"
            >
                <DialogTitle>
                    {estaActivaSeleccionada ? "Dar de baja ubicación" : "Reactivar ubicación"}
                </DialogTitle>
                <DialogContent className="space-y-3">
                    {errorEstado && <Alert severity="error">{errorEstado}</Alert>}
                    <DialogContentText>
                        {estaActivaSeleccionada
                            ? `¿Seguro que deseas dar de baja la ubicación "${ubicacionCambioEstado?.nombre}"? Solo será posible si no contiene sub-ubicaciones activas ni activos asignados.`
                            : `¿Deseas volver a dar de alta la ubicación "${ubicacionCambioEstado?.nombre}"?`}
                    </DialogContentText>
                </DialogContent>
                <DialogActions className="px-6 pb-4">
                    <Button onClick={handleCerrarCambioEstado} disabled={procesandoEstado}>
                        Cancelar
                    </Button>
                    <Button
                        onClick={handleConfirmarCambioEstado}
                        variant="contained"
                        color={estaActivaSeleccionada ? "error" : "success"}
                        disabled={procesandoEstado}
                    >
                        {procesandoEstado
                            ? "Procesando..."
                            : estaActivaSeleccionada
                                ? "Dar de baja"
                                : "Dar de alta"}
                    </Button>
                </DialogActions>
            </Dialog>
        </div>
    );
}