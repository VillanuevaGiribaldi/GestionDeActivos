import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    listarMantenimientos,
    modificarMantenimiento,
    finalizarMantenimiento,
    bajaMantenimiento,
    altaMantenimiento,
} from '../../assets/services/mantenimientoService';
import { listarProveedores } from '../../assets/services/proveedorService';
import { getEstados } from '../../assets/services/estadoService';
import type { Mantenimiento } from '../../types/mantenimiento';
import type { Proveedor } from '../../types/proveedor';
import type { Estado } from '../../types/estado';
import {
    Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow, Paper, Chip,
    Button, IconButton, Tooltip, Dialog, DialogTitle,
    DialogContent, DialogContentText, DialogActions,
    TextField, MenuItem, Alert
} from "@mui/material";
import EditIcon from '@mui/icons-material/Edit';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import Autocompletar from '@/components/Autocompletar';

const hoyISO = () => new Date().toISOString().slice(0, 10);

const extraerFechaInput = (fechaStr?: string | null) => {
    if (!fechaStr) return '';
    return String(fechaStr).slice(0, 10);
};

export default function Mantenimientos() {
    const navigate = useNavigate();

    const [mantenimientos, setMantenimientos] = useState<Mantenimiento[]>([]);
    const [proveedores, setProveedores] = useState<Proveedor[]>([]);
    const [estados, setEstados] = useState<Estado[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Modal Crear / Editar
    const [modalAbierto, setModalAbierto] = useState(false);
    const [mantEditando, setMantEditando] = useState<Mantenimiento | null>(null);
    const [idProveedorSel, setIdProveedorSel] = useState<string>('');
    const [fallaReportada, setFallaReportada] = useState('');
    const [fechaEnvio, setFechaEnvio] = useState(hoyISO());
    // Campos extra solo en edición
    const [reparacionEdit, setReparacionEdit] = useState('');
    const [fechaDevolucionEdit, setFechaDevolucionEdit] = useState('');
    const [costoEdit, setCostoEdit] = useState('');
    const [guardando, setGuardando] = useState(false);
    const [errorForm, setErrorForm] = useState<string | null>(null);

    // Modal Finalizar mantenimiento
    const [mantFinalizando, setMantFinalizando] = useState<Mantenimiento | null>(null);
    const [reparacionFin, setReparacionFin] = useState('');
    const [fechaDevolucionFin, setFechaDevolucionFin] = useState(hoyISO());
    const [costoFin, setCostoFin] = useState('');
    const [idEstadoPostReparacion, setIdEstadoPostReparacion] = useState<string>('');
    const [finalizando, setFinalizando] = useState(false);
    const [errorFin, setErrorFin] = useState<string | null>(null);

    // Modal Baja / Alta lógica
    const [mantCambioEstado, setMantCambioEstado] = useState<Mantenimiento | null>(null);
    const [procesandoEstado, setProcesandoEstado] = useState(false);
    const [errorEstado, setErrorEstado] = useState<string | null>(null);

    const fetchDatos = async () => {
        setCargando(true);
        try {
            const [resMant, resProv, resEst] = await Promise.all([
                listarMantenimientos(),
                listarProveedores(),
                getEstados(),
            ]);

            if (resMant.error) {
                setError(resMant.error);
            } else {
                const dataMant = (resMant as any).mantenimientos || resMant.data || [];
                setMantenimientos(dataMant);
            }

            if (!resProv.error) {
                setProveedores((resProv as any).proveedores || resProv.data || []);
            }
            if (!resEst.error) {
                setEstados((resEst as any).estados || resEst.data || []);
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

    const proveedoresDisponibles = proveedores.filter(
        (p) => p.estado === 'A' || p.idProveedor === mantEditando?.idProveedor
    );

    const estadosActivos = estados.filter((e) => e.estado === 'A');

    // --- Editar ---

    const handleAbrirEditar = (e: React.MouseEvent, mant: Mantenimiento) => {
        e.stopPropagation();
        setMantEditando(mant);
        setIdProveedorSel(String(mant.idProveedor));
        setFallaReportada(mant.fallaReportada || '');
        setFechaEnvio(extraerFechaInput(mant.fechaEnvio) || hoyISO());
        setReparacionEdit(mant.reparacionRealizada || '');
        setFechaDevolucionEdit(extraerFechaInput(mant.fechaDevolucion));
        setCostoEdit(
            mant.costoTotal !== null && mant.costoTotal !== undefined
                ? String(mant.costoTotal)
                : ''
        );
        setErrorForm(null);
        setModalAbierto(true);
    };

    const handleCerrarModal = () => {
        if (guardando) return;
        setModalAbierto(false);
        setMantEditando(null);
        setErrorForm(null);
    };

    const handleGuardarMantenimiento = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!mantEditando) return;
        setErrorForm(null);

        if (!idProveedorSel || !fechaEnvio) {
            setErrorForm("Proveedor y fecha de envío son obligatorios");
            return;
        }

        const costoNum = costoEdit.trim() !== '' ? parseFloat(costoEdit) : null;
        if (costoNum !== null && (isNaN(costoNum) || costoNum < 0)) {
            setErrorForm("El costo total debe ser un número válido mayor o igual a 0");
            return;
        }

        setGuardando(true);
        try {
            const respuesta = await modificarMantenimiento(mantEditando.idMantenimiento, {
                idProveedor: parseInt(idProveedorSel, 10),
                fallaReportada: fallaReportada.trim(),
                fechaEnvio,
                reparacionRealizada: reparacionEdit.trim() || null,
                fechaDevolucion: fechaDevolucionEdit || null,
                costoTotal: costoNum,
            });

            if (respuesta.error) {
                setErrorForm(respuesta.error);
            } else {
                handleCerrarModal();
                await fetchDatos();
            }
        } catch (err) {
            setErrorForm(
                err instanceof Error ? err.message : "No se pudo modificar el mantenimiento"
            );
        } finally {
            setGuardando(false);
        }
    };

    // --- Finalizar Mantenimiento ---
    const handleAbrirFinalizar = (e: React.MouseEvent, mant: Mantenimiento) => {
        e.stopPropagation();
        const estadoOperativo = estadosActivos.find((est) =>
            est.nombre.toLowerCase().includes('operativ')
        );
        setMantFinalizando(mant);
        setReparacionFin(mant.reparacionRealizada || '');
        setFechaDevolucionFin(hoyISO());
        setCostoFin('');
        setIdEstadoPostReparacion(estadoOperativo ? String(estadoOperativo.idEstado) : '');
        setErrorFin(null);
    };

    const handleCerrarFinalizar = () => {
        if (finalizando) return;
        setMantFinalizando(null);
        setErrorFin(null);
    };

    const handleConfirmarFinalizar = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!mantFinalizando) return;
        setErrorFin(null);

        if (!fechaDevolucionFin || !idEstadoPostReparacion) {
            setErrorFin("Fecha de devolución y estado post-reparación son obligatorios");
            return;
        }

        const costoNum = costoFin.trim() !== '' ? parseFloat(costoFin) : null;
        if (costoNum !== null && (isNaN(costoNum) || costoNum < 0)) {
            setErrorFin("El costo total debe ser un número válido mayor o igual a 0");
            return;
        }

        setFinalizando(true);
        try {
            const respuesta = await finalizarMantenimiento(mantFinalizando.idMantenimiento, {
                reparacionRealizada: reparacionFin.trim(),
                fechaDevolucion: fechaDevolucionFin,
                costoTotal: costoNum,
                idEstadoPostReparacion: parseInt(idEstadoPostReparacion, 10),
            });

            if (respuesta.error) {
                setErrorFin(respuesta.error);
            } else {
                handleCerrarFinalizar();
                await fetchDatos();
            }
        } catch (err) {
            setErrorFin(
                err instanceof Error ? err.message : "No se pudo finalizar el mantenimiento"
            );
        } finally {
            setFinalizando(false);
        }
    };

    // --- Baja / Alta lógica ---
    const handleAbrirCambioEstado = (e: React.MouseEvent, mant: Mantenimiento) => {
        e.stopPropagation();
        setErrorEstado(null);
        setMantCambioEstado(mant);
    };

    const handleCerrarCambioEstado = () => {
        if (procesandoEstado) return;
        setMantCambioEstado(null);
        setErrorEstado(null);
    };

    const handleConfirmarCambioEstado = async () => {
        if (!mantCambioEstado) return;

        setProcesandoEstado(true);
        setErrorEstado(null);

        const esActivo = mantCambioEstado.estado !== 'I';
        try {
            const respuesta = esActivo
                ? await bajaMantenimiento(mantCambioEstado.idMantenimiento)
                : await altaMantenimiento(mantCambioEstado.idMantenimiento);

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
                    : esActivo
                        ? "No se pudo dar de baja el mantenimiento"
                        : "No se pudo reactivar el mantenimiento"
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

    const estaActivoSeleccionado = mantCambioEstado?.estado !== 'I';

    return (
        <div className="p-6 space-y-6">
            <h1 className="text-3xl font-bold text-gray-800">Registro de Mantenimientos</h1>

            <TableContainer component={Paper} className="shadow-sm border border-gray-100">
                <Table stickyHeader size="small">
                    <TableHead>
                        <TableRow>
                            <TableCell><strong>ID</strong></TableCell>
                            <TableCell><strong>Activo</strong></TableCell>
                            <TableCell><strong>Proveedor</strong></TableCell>
                            <TableCell><strong>Falla Reportada</strong></TableCell>
                            <TableCell><strong>Envío</strong></TableCell>
                            <TableCell><strong>Costo</strong></TableCell>
                            <TableCell><strong>Estado</strong></TableCell>
                            <TableCell align="right"><strong>Acciones</strong></TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {cargando ? (
                            <TableRow>
                                <TableCell colSpan={8} align="center" className="py-8">
                                    Cargando historial de reparaciones...
                                </TableCell>
                            </TableRow>
                        ) : mantenimientos.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={8} align="center" className="py-8 text-gray-500">
                                    No hay mantenimientos registrados
                                </TableCell>
                            </TableRow>
                        ) : (
                            mantenimientos.map((mant) => {
                                const esActivo = mant.estado !== 'I';
                                const enCurso = esActivo && !mant.fechaDevolucion;

                                return (
                                    <TableRow
                                        key={mant.idMantenimiento}
                                        hover
                                        onClick={() => navigate(`/mantenimiento/${mant.idMantenimiento}`)}
                                        style={{ cursor: 'pointer' }}
                                    >
                                        <TableCell>{mant.idMantenimiento}</TableCell>
                                        <TableCell className="font-medium text-gray-900">
                                            {mant.nombreActivo || `Activo #${mant.idActivo}`}
                                            {mant.numeroSerie && (
                                                <span className="block text-xs text-gray-500">
                                                    {mant.numeroSerie}
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-gray-600">
                                            {mant.nombreProveedor || `Proveedor #${mant.idProveedor}`}
                                        </TableCell>
                                        <TableCell className="text-gray-600">
                                            {mant.fallaReportada || "-"}
                                        </TableCell>
                                        <TableCell className="text-gray-600">
                                            {new Date(mant.fechaEnvio).toLocaleDateString('es-AR')}
                                        </TableCell>
                                        <TableCell className="text-gray-900 font-medium">
                                            {mant.costoTotal !== null && mant.costoTotal !== undefined
                                                ? `$ ${Number(mant.costoTotal).toLocaleString('es-AR', { minimumFractionDigits: 2 })}`
                                                : "-"}
                                        </TableCell>
                                        <TableCell>
                                            {!esActivo ? (
                                                <Chip
                                                    label="Anulado"
                                                    color="error"
                                                    size="small"
                                                    variant="outlined"
                                                />
                                            ) : mant.fechaDevolucion ? (
                                                <Chip
                                                    label="Finalizado"
                                                    color="success"
                                                    size="small"
                                                    variant="outlined"
                                                />
                                            ) : (
                                                <Chip
                                                    label="En Curso"
                                                    color="warning"
                                                    size="small"
                                                    variant="filled"
                                                />
                                            )}
                                        </TableCell>
                                        <TableCell align="right" className="whitespace-nowrap">
                                            {enCurso && (
                                                <Tooltip title="Finalizar mantenimiento">
                                                    <IconButton
                                                        size="small"
                                                        color="success"
                                                        onClick={(e) => handleAbrirFinalizar(e, mant)}
                                                    >
                                                        <TaskAltIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            )}

                                            <Tooltip title="Editar registro">
                                                <IconButton
                                                    size="small"
                                                    color="primary"
                                                    onClick={(e) => handleAbrirEditar(e, mant)}
                                                >
                                                    <EditIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>

                                            {esActivo ? (
                                                <Tooltip title="Dar de baja">
                                                    <IconButton
                                                        size="small"
                                                        color="error"
                                                        onClick={(e) => handleAbrirCambioEstado(e, mant)}
                                                    >
                                                        <BlockIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            ) : (
                                                <Tooltip title="Dar de alta">
                                                    <IconButton
                                                        size="small"
                                                        color="success"
                                                        onClick={(e) => handleAbrirCambioEstado(e, mant)}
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

            {/* Modal de Editar */}
            <Dialog open={modalAbierto} onClose={handleCerrarModal} fullWidth maxWidth="sm">
                <form onSubmit={handleGuardarMantenimiento}>
                    <DialogTitle>
                        Editar Mantenimiento #{mantEditando?.idMantenimiento}
                    </DialogTitle>
                    <DialogContent className="space-y-4 !pt-2">
                        {errorForm && <Alert severity="error">{errorForm}</Alert>}

                        <TextField
                            select
                            label="Proveedor / Servicio Técnico"
                            fullWidth
                            required
                            value={idProveedorSel}
                            onChange={(e) => setIdProveedorSel(e.target.value)}
                        >
                            {proveedoresDisponibles.map((p) => (
                                <MenuItem key={p.idProveedor} value={String(p.idProveedor)}>
                                    {p.nombre}
                                </MenuItem>
                            ))}
                        </TextField>
                        {/* {
                        !mantEditando && (
                        <Autocompletar
                            label="Activo"
                            opciones={activos.map(t => ({
                                id: t.idActivo,
                                nombre: t.nombreActivo
                            }))}
                            value={parseInt(idActivoSel)}
                            onChange={(valor) => setIdActivoSel(String(valor))}
                        />
                        
                        ) }*/
                        }

                        <Autocompletar
                            label="Proveedor"
                            opciones={proveedoresDisponibles.map(t => ({
                                id: t.idProveedor,
                                nombre: t.nombre
                            }))}
                            value={parseInt(idProveedorSel)}
                            onChange={(valor) => setIdProveedorSel(String(valor))}
                        />

                        <TextField
                            label="Fecha de Envío"
                            type="date"
                            fullWidth
                            required
                            value={fechaEnvio}
                            onChange={(e) => setFechaEnvio(e.target.value)}
                            slotProps={{ inputLabel: { shrink: true } }}
                        />

                        <TextField
                            label="Falla Reportada"
                            fullWidth
                            required
                            multiline
                            rows={2}
                            value={fallaReportada}
                            onChange={(e) => setFallaReportada(e.target.value)}
                            placeholder="Ej: No enciende la fuente de alimentación"
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <TextField
                                label="Fecha de Devolución (opcional)"
                                type="date"
                                fullWidth
                                value={fechaDevolucionEdit}
                                onChange={(e) => setFechaDevolucionEdit(e.target.value)}
                                slotProps={{ inputLabel: { shrink: true } }}
                            />
                            <TextField
                                label="Costo Total (opcional)"
                                type="number"
                                fullWidth
                                value={costoEdit}
                                onChange={(e) => setCostoEdit(e.target.value)}
                                slotProps={{ htmlInput: { step: "0.01", min: "0" } }}
                                placeholder="Ej: 45000.00"
                            />
                        </div>

                        <TextField
                            label="Reparación Realizada (opcional)"
                            fullWidth
                            multiline
                            rows={2}
                            value={reparacionEdit}
                            onChange={(e) => setReparacionEdit(e.target.value)}
                        />
                    </DialogContent>
                    <DialogActions className="px-6 pb-4">
                        <Button onClick={handleCerrarModal} disabled={guardando}>
                            Cancelar
                        </Button>
                        <Button type="submit" variant="contained" disabled={guardando}>
                            {guardando ? "Guardando..." : "Guardar Cambios"}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>

            {/* Modal Finalizar Mantenimiento */}
            <Dialog
                open={Boolean(mantFinalizando)}
                onClose={handleCerrarFinalizar}
                fullWidth
                maxWidth="sm"
            >
                <form onSubmit={handleConfirmarFinalizar}>
                    <DialogTitle>
                        Finalizar Mantenimiento #{mantFinalizando?.idMantenimiento}
                    </DialogTitle>
                    <DialogContent className="space-y-4 !pt-2">
                        {errorFin && <Alert severity="error">{errorFin}</Alert>}

                        <DialogContentText>
                            Activo: <strong>{mantFinalizando?.nombreActivo || `#${mantFinalizando?.idActivo}`}</strong>
                        </DialogContentText>

                        <TextField
                            label="Reparación Realizada"
                            fullWidth
                            required
                            multiline
                            rows={2}
                            autoFocus
                            value={reparacionFin}
                            onChange={(e) => setReparacionFin(e.target.value)}
                            placeholder="Ej: Reemplazo de fuente y limpieza interna"
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <TextField
                                label="Fecha de Devolución"
                                type="date"
                                fullWidth
                                required
                                value={fechaDevolucionFin}
                                onChange={(e) => setFechaDevolucionFin(e.target.value)}
                                slotProps={{ inputLabel: { shrink: true } }}
                            />
                            <TextField
                                label="Costo Total"
                                type="number"
                                fullWidth
                                value={costoFin}
                                onChange={(e) => setCostoFin(e.target.value)}
                                slotProps={{ htmlInput: { step: "0.01", min: "0" } }}
                                placeholder="Ej: 35000.00"
                            />
                        </div>

                        <TextField
                            select
                            label="Estado Post-Reparación del Activo"
                            fullWidth
                            required
                            value={idEstadoPostReparacion}
                            onChange={(e) => setIdEstadoPostReparacion(e.target.value)}
                        >
                            {estadosActivos.map((est) => (
                                <MenuItem key={est.idEstado} value={String(est.idEstado)}>
                                    {est.nombre}
                                </MenuItem>
                            ))}
                        </TextField>
                    </DialogContent>
                    <DialogActions className="px-6 pb-4">
                        <Button onClick={handleCerrarFinalizar} disabled={finalizando}>
                            Cancelar
                        </Button>
                        <Button
                            type="submit"
                            variant="contained"
                            color="success"
                            disabled={finalizando}
                        >
                            {finalizando ? "Finalizando..." : "Finalizar"}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>

            {/* Modal de Confirmación de Baja / Alta */}
            <Dialog
                open={Boolean(mantCambioEstado)}
                onClose={handleCerrarCambioEstado}
                fullWidth
                maxWidth="xs"
            >
                <DialogTitle>
                    {estaActivoSeleccionado ? "Dar de baja mantenimiento" : "Reactivar mantenimiento"}
                </DialogTitle>
                <DialogContent className="space-y-3">
                    {errorEstado && <Alert severity="error">{errorEstado}</Alert>}
                    <DialogContentText>
                        {estaActivoSeleccionado
                            ? `¿Seguro que deseas dar de baja el mantenimiento #${mantCambioEstado?.idMantenimiento}?`
                            : `¿Deseas volver a habilitar el mantenimiento #${mantCambioEstado?.idMantenimiento}?`}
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