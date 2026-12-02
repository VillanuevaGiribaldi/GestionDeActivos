import { useEffect, useState } from 'react';
import {
    listarUsuarios,
    crearUsuario,
    modificarUsuario,
    bajaUsuario,
    altaUsuario,
} from '../../assets/services/usuarioService';
import { listarPersonas } from '../../assets/services/personaService';
import type { Usuario } from '../../types/usuario';
import type { Persona } from '../../types/persona';
import {
    Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow, Paper, Chip,
    Button, IconButton, Tooltip, Dialog, DialogTitle,
    DialogContent, DialogContentText, DialogActions,
    TextField, MenuItem, Alert
} from "@mui/material";
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

const ROLES_BASE = [
    { value: 'ADMIN', label: 'Administrador (ADMIN)' },
    { value: 'DEFAULT', label: 'Operador / Estándar (DEFAULT)' },
    { value: 'VIEW', label: 'Solo Lectura (VIEW)' },
];

export default function Usuarios() {
    const [usuarios, setUsuarios] = useState<Usuario[]>([]);
    const [personas, setPersonas] = useState<Persona[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Estados del modal de creación / edición
    const [modalAbierto, setModalAbierto] = useState(false);
    const [usuarioEditando, setUsuarioEditando] = useState<Usuario | null>(null);
    const [idPersonaSel, setIdPersonaSel] = useState<string>('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [rol, setRol] = useState('DEFAULT');
    const [guardando, setGuardando] = useState(false);
    const [errorForm, setErrorForm] = useState<string | null>(null);

    // Estados del modal de confirmación para baja / alta
    const [usuarioCambioEstado, setUsuarioCambioEstado] = useState<Usuario | null>(null);
    const [procesandoEstado, setProcesandoEstado] = useState(false);
    const [errorEstado, setErrorEstado] = useState<string | null>(null);

    const getEstadoUsuario = (u: Usuario) => u.estadoUsuario ?? u.estado;

    const fetchDatos = async () => {
        setCargando(true);
        try {
            const [resUsuarios, resPersonas] = await Promise.all([
                listarUsuarios(),
                listarPersonas(),
            ]);

            if (resUsuarios.error) {
                setError(resUsuarios.error);
            } else {
                const dataUsuarios = (resUsuarios as any).usuarios || resUsuarios.data || [];
                setUsuarios(dataUsuarios);
            }

            if (!resPersonas.error) {
                const dataPersonas = (resPersonas as any).personas || resPersonas.data || [];
                setPersonas(dataPersonas);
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

    // IDs de personas que ya tienen un usuario activo (excluyendo al que estamos editando)
    const personasConUsuarioActivo = new Set(
        usuarios
            .filter((u) => getEstadoUsuario(u) === 'A' && u.idUsuario !== usuarioEditando?.idUsuario)
            .map((u) => u.idPersona)
    );

    const personasDisponibles = personas.filter((p) => {
        if (usuarioEditando && p.idPersona === usuarioEditando.idPersona) return true;
        return p.estado === 'A' && !personasConUsuarioActivo.has(p.idPersona);
    });

    const rolesOpciones = ROLES_BASE.some((r) => r.value === rol)
        ? ROLES_BASE
        : [...ROLES_BASE, { value: rol, label: rol }];

    // --- Crear / Editar ---
    const handleAbrirCrear = () => {
        setUsuarioEditando(null);
        setIdPersonaSel('');
        setUsername('');
        setPassword('');
        setRol('DEFAULT');
        setErrorForm(null);
        setModalAbierto(true);
    };

    const handleAbrirEditar = (usuario: Usuario) => {
        setUsuarioEditando(usuario);
        setIdPersonaSel(String(usuario.idPersona));
        setUsername(usuario.username);
        setPassword('');
        setRol(usuario.rol);
        setErrorForm(null);
        setModalAbierto(true);
    };

    const handleCerrarModal = () => {
        if (guardando) return;
        setModalAbierto(false);
        setUsuarioEditando(null);
        setIdPersonaSel('');
        setUsername('');
        setPassword('');
        setRol('DEFAULT');
        setErrorForm(null);
    };

    const handleGuardarUsuario = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorForm(null);

        if (!idPersonaSel || !username.trim() || !rol.trim()) {
            setErrorForm("Persona, nombre de usuario y rol son obligatorios");
            return;
        }

        if (!usuarioEditando && !password) {
            setErrorForm("La contraseña es obligatoria para crear un usuario");
            return;
        }

        setGuardando(true);
        try {
            const idPersonaNum = parseInt(idPersonaSel, 10);

            const respuesta = usuarioEditando
                ? await modificarUsuario(usuarioEditando.idUsuario, {
                    idPersona: idPersonaNum,
                    username: username.trim(),
                    password: password || undefined,
                    rol: rol.trim(),
                })
                : await crearUsuario({
                    idPersona: idPersonaNum,
                    username: username.trim(),
                    password,
                    rol: rol.trim(),
                });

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
                    : usuarioEditando
                        ? "No se pudo modificar el usuario"
                        : "No se pudo crear el usuario"
            );
        } finally {
            setGuardando(false);
        }
    };

    // --- Baja / Alta lógica ---
    const handleAbrirCambioEstado = (usuario: Usuario) => {
        setErrorEstado(null);
        setUsuarioCambioEstado(usuario);
    };

    const handleCerrarCambioEstado = () => {
        if (procesandoEstado) return;
        setUsuarioCambioEstado(null);
        setErrorEstado(null);
    };

    const handleConfirmarCambioEstado = async () => {
        if (!usuarioCambioEstado) return;

        setProcesandoEstado(true);
        setErrorEstado(null);

        const esActivo = getEstadoUsuario(usuarioCambioEstado) === 'A';
        try {
            const respuesta = esActivo
                ? await bajaUsuario(usuarioCambioEstado.idUsuario)
                : await altaUsuario(usuarioCambioEstado.idUsuario);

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
                        ? "No se pudo dar de baja el usuario"
                        : "No se pudo reactivar el usuario"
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

    const estaActivoSeleccionado = usuarioCambioEstado ? getEstadoUsuario(usuarioCambioEstado) === 'A' : false;

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold text-gray-800">Gestión de Usuarios</h1>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={handleAbrirCrear}
                >
                    Nuevo Usuario
                </Button>
            </div>

            <TableContainer component={Paper} className="shadow-sm border border-gray-100">
                <Table stickyHeader size="small">
                    <TableHead>
                        <TableRow>
                            <TableCell><strong>ID</strong></TableCell>
                            <TableCell><strong>Usuario</strong></TableCell>
                            <TableCell><strong>Persona Asociada</strong></TableCell>
                            <TableCell><strong>Rol</strong></TableCell>
                            <TableCell><strong>Estado</strong></TableCell>
                            <TableCell align="right"><strong>Acciones</strong></TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {cargando ? (
                            <TableRow>
                                <TableCell colSpan={6} align="center" className="py-8">
                                    Cargando usuarios...
                                </TableCell>
                            </TableRow>
                        ) : usuarios.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} align="center" className="py-8 text-gray-500">
                                    No hay usuarios registrados
                                </TableCell>
                            </TableRow>
                        ) : (
                            usuarios.map((usuario) => {
                                const esActivo = getEstadoUsuario(usuario) === 'A';
                                const nombreCompleto = usuario.nombre
                                    ? `${usuario.nombre} ${usuario.apellido || ''}`.trim()
                                    : `Persona #${usuario.idPersona}`;

                                return (
                                    <TableRow key={usuario.idUsuario} hover>
                                        <TableCell>{usuario.idUsuario}</TableCell>
                                        <TableCell className="font-medium text-gray-900">
                                            {usuario.username}
                                        </TableCell>
                                        <TableCell className="text-gray-600">
                                            {nombreCompleto}
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                label={usuario.rol}
                                                color={usuario.rol === 'ADMIN' ? 'primary' : 'default'}
                                                size="small"
                                                variant="outlined"
                                            />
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
                                            <Tooltip title="Editar usuario">
                                                <IconButton
                                                    size="small"
                                                    color="primary"
                                                    onClick={() => handleAbrirEditar(usuario)}
                                                >
                                                    <EditIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>

                                            {esActivo ? (
                                                <Tooltip title="Dar de baja">
                                                    <IconButton
                                                        size="small"
                                                        color="error"
                                                        onClick={() => handleAbrirCambioEstado(usuario)}
                                                    >
                                                        <BlockIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            ) : (
                                                <Tooltip title="Dar de alta">
                                                    <IconButton
                                                        size="small"
                                                        color="success"
                                                        onClick={() => handleAbrirCambioEstado(usuario)}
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
                <form onSubmit={handleGuardarUsuario}>
                    <DialogTitle>
                        {usuarioEditando
                            ? `Editar Usuario #${usuarioEditando.idUsuario}`
                            : "Nuevo Usuario"}
                    </DialogTitle>
                    <DialogContent className="space-y-4 !pt-2">
                        {errorForm && <Alert severity="error">{errorForm}</Alert>}

                        <TextField
                            select
                            label="Persona"
                            fullWidth
                            required
                            value={idPersonaSel}
                            onChange={(e) => setIdPersonaSel(e.target.value)}
                            helperText={
                                personasDisponibles.length === 0
                                    ? "No hay personas activas disponibles sin usuario"
                                    : "Solo se muestran personas activas sin otra cuenta activa"
                            }
                        >
                            {personasDisponibles.map((p) => (
                                <MenuItem key={p.idPersona} value={String(p.idPersona)}>
                                    {p.nombre} {p.apellido} — DNI {p.dni} ({p.cargo || 'Sin cargo'})
                                </MenuItem>
                            ))}
                        </TextField>

                        <TextField
                            label="Nombre de usuario (username)"
                            fullWidth
                            required
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="Ej: crodriguez"
                        />

                        <TextField
                            label={usuarioEditando ? "Nueva contraseña (opcional)" : "Contraseña"}
                            type="password"
                            fullWidth
                            required={!usuarioEditando}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            helperText={
                                usuarioEditando
                                    ? "Déjalo vacío para mantener la contraseña actual"
                                    : "Se almacenará cifrada automáticamente"
                            }
                        />

                        <TextField
                            select
                            label="Rol"
                            fullWidth
                            required
                            value={rol}
                            onChange={(e) => setRol(e.target.value)}
                        >
                            {rolesOpciones.map((r) => (
                                <MenuItem key={r.value} value={r.value}>
                                    {r.label}
                                </MenuItem>
                            ))}
                        </TextField>
                    </DialogContent>
                    <DialogActions className="px-6 pb-4">
                        <Button onClick={handleCerrarModal} disabled={guardando}>
                            Cancelar
                        </Button>
                        <Button type="submit" variant="contained" disabled={guardando}>
                            {guardando
                                ? "Guardando..."
                                : usuarioEditando
                                    ? "Guardar Cambios"
                                    : "Guardar"}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>

            {/* Modal de Confirmación de Baja / Alta */}
            <Dialog
                open={Boolean(usuarioCambioEstado)}
                onClose={handleCerrarCambioEstado}
                fullWidth
                maxWidth="xs"
            >
                <DialogTitle>
                    {estaActivoSeleccionado ? "Dar de baja usuario" : "Reactivar usuario"}
                </DialogTitle>
                <DialogContent className="space-y-3">
                    {errorEstado && <Alert severity="error">{errorEstado}</Alert>}
                    <DialogContentText>
                        {estaActivoSeleccionado
                            ? `¿Seguro que deseas dar de baja al usuario "${usuarioCambioEstado?.username}"? Perderá el acceso al sistema.`
                            : `¿Deseas volver a habilitar al usuario "${usuarioCambioEstado?.username}"?`}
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