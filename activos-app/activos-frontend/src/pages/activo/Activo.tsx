import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
    Button, IconButton, Tooltip, Dialog, DialogTitle,
    DialogContent, DialogActions, TextField, MenuItem, Alert
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import QrCode2Icon from "@mui/icons-material/QrCode2";
import ModalQrActivo from "../../components/ModalQrActivo.tsx";
import EditIcon from "@mui/icons-material/Edit";
import BlockIcon from "@mui/icons-material/Block";
import type { Activo, Componente, Valor } from "../../types/activo.tsx";
import type { Estado } from "../../types/estado.tsx";
import "../../styles/Activo.css";
import {
    getActivo,
    modificarValorActivo,
    bajaActivo, altaActivo
} from "../../assets/services/activoService.tsx";
import { getEstados } from "../../assets/services/estadoService.tsx";
import GaleriaImagenes from "../../components/GaleriaImagenes.tsx";
import HistorialActivo from "../../components/HistorialActivo.tsx";
import ModalActivo from "../../components/ModalActivo.tsx";
import BuildIcon from "@mui/icons-material/Build";
import ModalNuevoMantenimiento from "../../components/ModalNuevoMantenimiento.tsx";
import BotonAgregarImagen from "@/components/BotonAgregarImagen.tsx";
import { subirImagen } from "@/assets/services/imagenService.tsx";

/* ---------- helpers ---------- */

const formatearFecha = (iso: string) =>
    new Date(iso).toLocaleString("es-AR", {
        dateStyle: "medium",
        timeStyle: "short",
    });

const formatearPrecio = (precio: string | null) =>
    precio === null
        ? "—"
        : "$ " +
        Number(precio).toLocaleString("es-AR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
        });

const claseEstado = (estado: string) => {
    const e = estado.toLowerCase();
    if (e.includes("operativo")) return "badge badge-ok";
    if (e.includes("reparaci")) return "badge badge-warn";
    if (e.includes("baja")) return "badge badge-danger";
    return "badge badge-neutral";
};

/* ---------- subcomponentes ---------- */

function Campo({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
    return (
        <div className="campo">
            <dt>{etiqueta}</dt>
            <dd>{children}</dd>
        </div>
    );
}

function Ubicacion({ ruta }: { ruta: string }) {
    const partes = ruta?.split(" > ") || [];
    return (
        <span className="breadcrumb">
            {partes.map((parte, i) => (
                <span key={i}>
                    {i > 0 && <span className="breadcrumb-sep"> › </span>}
                    {parte}
                </span>
            ))}
        </span>
    );
}

function ListaValores({
    valores,
    onEditarValor,
}: {
    valores: Valor[];
    onEditarValor: (v: Valor) => void;
}) {
    if (valores.length === 0) {
        return <p className="vacio">Este activo no tiene atributos cargados.</p>;
    }
    return (
        <dl className="grid-campos">
            {valores.map((v) => (
                <Campo key={v.idAtributo} etiqueta={v.Atributo}>
                    <span className="inline-flex items-center gap-1">
                        {v.valor ?? <span className="vacio">—</span>}
                        <Tooltip title={`Editar ${v.Atributo}`}>
                            <IconButton
                                size="small"
                                color="primary"
                                onClick={() => onEditarValor(v)}
                            >
                                <EditIcon sx={{ fontSize: 15 }} />
                            </IconButton>
                        </Tooltip>
                    </span>
                </Campo>
            ))}
        </dl>
    );
}

function ListaComponentes({ componentes }: { componentes: Componente[] }) {
    if (componentes.length === 0) {
        return <p className="vacio">Este activo no tiene componentes.</p>;
    }
    return (
        <ul className="componentes">
            {componentes.map((c) => (
                <li key={c.idActivo}>
                    <Link to={`/activo/${c.idActivo}`} className="componente">
                        <div className="componente-header">
                            <strong>{c.nombre ?? c["nombre del activo"] ?? `Activo #${c.idActivo}`}</strong>
                            <span className="badge badge-neutral">{c.tipo}</span>
                        </div>
                        <dl className="componente-datos">
                            <Campo etiqueta="Marca">{c.marca}</Campo>
                            <Campo etiqueta="Modelo">{c.modelo ?? "—"}</Campo>
                            <Campo etiqueta="N° de serie">{c.numeroSerie ?? "—"}</Campo>
                        </dl>
                    </Link>
                </li>
            ))}
        </ul>
    );
}

function ActivoPadre({ padre }: { padre?: Componente | Componente[] | null }) {
    const item = Array.isArray(padre) ? padre[0] : padre;

    if (!item) {
        return <p className="vacio">Este activo no es componente de otro activo.</p>;
    }

    return (
        <ul className="componentes">
            <li>
                <Link to={`/activo/${item.idActivo}`} className="componente">
                    <div className="componente-header">
                        <strong>
                            {item.nombre ?? item["nombre del activo"] ?? `Activo #${item.idActivo}`}
                        </strong>
                        <span className="badge badge-neutral">{item.tipo}</span>
                    </div>
                    <dl className="componente-datos">
                        <Campo etiqueta="Marca">{item.marca}</Campo>
                        <Campo etiqueta="Modelo">{item.modelo ?? "—"}</Campo>
                        <Campo etiqueta="N° de serie">{item.numeroSerie ?? "—"}</Campo>
                    </dl>
                </Link>
            </li>
        </ul>
    );
}

function Seccion({
    titulo,
    cantidad,
    children,
}: {
    titulo: string;
    cantidad?: number;
    children: React.ReactNode;
}) {
    return (
        <section className="card">
            <h2>
                {titulo}
                {cantidad !== undefined && <span className="contador">{cantidad}</span>}
            </h2>
            {children}
        </section>
    );
}

/* ---------- página ---------- */

export default function ActivoPage() {
    const { id } = useParams<{ id: string }>();

    const [activo, setActivo] = useState<Activo | null>(null);
    const [padre, setPadre] = useState<Activo | null>(null);
    const [estados, setEstados] = useState<Estado[]>([]);
    const [error, setError] = useState("");
    const [cargando, setCargando] = useState(true);
    const [recargaHistorial, setRecargaHistorial] = useState(0);

    // Modal Editar Activo
    const [modalEditarAbierto, setModalEditarAbierto] = useState(false);

    // Modal Nuevo Mantenimiento  
    const [modalMantenimientoAbierto, setModalMantenimientoAbierto] = useState(false);
    const [modalQrAbierto, setModalQrAbierto] = useState(false);

    // Modal Editar Valor de Atributo
    const [valorEditando, setValorEditando] = useState<Valor | null>(null);
    const [nuevoValorTexto, setNuevoValorTexto] = useState("");
    const [guardandoValor, setGuardandoValor] = useState(false);
    const [errorValor, setErrorValor] = useState<string | null>(null);

    // Modal Baja Lógica
    const [modalBajaAbierto, setModalBajaAbierto] = useState(false);
    const [idEstadoBaja, setIdEstadoBaja] = useState("");
    const [comentarioBaja, setComentarioBaja] = useState("");
    const [procesandoBaja, setProcesandoBaja] = useState(false);
    const [errorBaja, setErrorBaja] = useState<string | null>(null);

    // Modal Alta Lógica / Reactivación
    const [modalAltaAbierto, setModalAltaAbierto] = useState(false);
    const [idEstadoAlta, setIdEstadoAlta] = useState("");
    const [comentarioAlta, setComentarioAlta] = useState("");
    const [procesandoAlta, setProcesandoAlta] = useState(false);
    const [errorAlta, setErrorAlta] = useState<string | null>(null);

    const cargar = useCallback(async () => {
        setCargando(true);
        setError("");
        try {
            if (!id) throw new Error("ID inexistente");

            const [response, resEstados] = await Promise.all([
                getActivo(parseInt(id, 10)),
                getEstados({ estado: "A" }),
            ]);

            if (response.error) {
                setError(response.error);
            } else {
                setActivo(response.data as Activo);
            }

            if (!resEstados.error) {
                setEstados((resEstados as any).estados || resEstados.data || []);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Error desconocido");
        } finally {
            setCargando(false);
        }
    }, [id]);

    useEffect(() => {
        cargar();
    }, [cargar]);

    // --- Editar Atributo ---
    const handleAbrirEditarValor = (v: Valor) => {
        setValorEditando(v);
        setNuevoValorTexto(v.valor ?? "");
        setErrorValor(null);
    };

    const handleGuardarValor = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!activo || !valorEditando) return;
        setGuardandoValor(true);
        setErrorValor(null);

        try {
            const res = await modificarValorActivo(
                activo.idActivo,
                valorEditando.idAtributo,
                nuevoValorTexto.trim() || null
            );
            if (res.error) {
                setErrorValor(res.error);
            } else {
                setValorEditando(null);
                await cargar();
                setRecargaHistorial((n) => n + 1);
            }
        } catch (err) {
            setErrorValor(err instanceof Error ? err.message : "No se pudo actualizar el atributo");
        } finally {
            setGuardandoValor(false);
        }
    };

    // --- Baja Lógica ---
    const handleAbrirBaja = () => {
        const estadoBajaDef = estados.find((e) => e.nombre.toLowerCase().includes("baja"));
        setIdEstadoBaja(estadoBajaDef ? String(estadoBajaDef.idEstado) : "");
        setComentarioBaja("");
        setErrorBaja(null);
        setModalBajaAbierto(true);
    };

    const handleConfirmarBaja = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!activo) return;
        if (!idEstadoBaja) {
            setErrorBaja("Debe seleccionar el estado de baja");
            return;
        }

        setProcesandoBaja(true);
        setErrorBaja(null);
        try {
            const res = await bajaActivo(
                activo.idActivo,
                parseInt(idEstadoBaja, 10),
                comentarioBaja.trim() || "Baja lógica del sistema"
            );
            if (res.error) {
                setErrorBaja(res.error);
            } else {
                setModalBajaAbierto(false);
                await cargar();
                setRecargaHistorial((n) => n + 1);
            }
        } catch (err) {
            setErrorBaja(err instanceof Error ? err.message : "No se pudo dar de baja el activo");
        } finally {
            setProcesandoBaja(false);
        }
    };

    // --- Alta Lógica / Reactivación ---
    const handleAbrirAlta = () => {
        const estadoOp = estados.find((e) => e.nombre.toLowerCase().includes("operativ"));
        setIdEstadoAlta(estadoOp ? String(estadoOp.idEstado) : "");
        setComentarioAlta("");
        setErrorAlta(null);
        setModalAltaAbierto(true);
    };

    const handleConfirmarAlta = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!activo) return;
        if (!idEstadoAlta) {
            setErrorAlta("Debe seleccionar el estado de alta");
            return;
        }

        setProcesandoAlta(true);
        setErrorAlta(null);
        try {
            const res = await altaActivo(
                activo.idActivo,
                parseInt(idEstadoAlta, 10),
                comentarioAlta.trim() || "Alta / Reactivación del activo"
            );
            if (res.error) {
                setErrorAlta(res.error);
            } else {
                setModalAltaAbierto(false);
                await cargar();
                setRecargaHistorial((n) => n + 1);
            }
        } catch (err) {
            setErrorAlta(err instanceof Error ? err.message : "No se pudo dar de alta el activo");
        } finally {
            setProcesandoAlta(false);
        }
    };

    if (cargando) return <main className="activo-page"><p>Cargando…</p></main>;
    if (error) return <main className="activo-page"><p className="activo-error">{error}</p></main>;
    if (!activo) return null;

    const estaDeBaja = activo.estado.toLowerCase().includes("baja");

    return (
        <main className="activo-page">
            <header className="activo-header">
                <div>
                    <p className="activo-sub">
                        {activo.tipo} · {activo.marca}
                    </p>
                    <h1>{activo["nombre del activo"]}</h1>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                    <span className={claseEstado(activo.estado)}>{activo.estado}</span>
                    <Button
                        className="header-button"
                        size="small"
                        variant="outlined"
                        startIcon={<EditIcon />}
                        onClick={() => setModalEditarAbierto(true)}
                    >
                        Editar
                    </Button>
                    <Button
                        className="header-button"
                        size="small"
                        variant="outlined"
                        color="warning"
                        startIcon={<BuildIcon />}
                        onClick={() => setModalMantenimientoAbierto(true)}
                    >
                        Mantenimiento
                    </Button>
                    {estaDeBaja ? (
                        <Button
                            className="header-button"
                            size="small"
                            variant="outlined"
                            color="success"
                            startIcon={<CheckCircleIcon />}
                            onClick={handleAbrirAlta}
                        >
                            Dar de alta
                        </Button>
                    ) : (
                        <Button
                            className="header-button"
                            size="small"
                            variant="outlined"
                            color="error"
                            startIcon={<BlockIcon />}
                            onClick={handleAbrirBaja}
                        >
                            Dar de baja
                        </Button>
                    )}
                    <Button
                        className="header-button"
                        size="small"
                        variant="outlined"
                        color="inherit"
                        startIcon={<QrCode2Icon />}
                        onClick={() => setModalQrAbierto(true)}
                    >
                        Ver QR
                    </Button>
                </div>
            </header>

            <Seccion titulo="Información general">
                <dl className="grid-campos">
                    <Campo etiqueta="Tipo">
                        <Link to={`/activos?idTipo=${activo.idTipo}`} className="campo-link">
                            {activo.tipo}
                        </Link>
                    </Campo>
                    <Campo etiqueta="Marca">
                        <Link to={`/activos?idMarca=${activo.idMarca}`} className="campo-link">
                            {activo.marca}
                        </Link>
                    </Campo>
                    <Campo etiqueta="Modelo">{activo.modelo ?? "—"}</Campo>
                    <Campo etiqueta="N° de serie">{activo.numeroSerie ?? "—"}</Campo>
                    <Campo etiqueta="Ubicación">
                        {activo.idUbicacion ? (
                            <Link to={`/activos?idUbicacion=${activo.idUbicacion}`} className="campo-link">
                                <Ubicacion ruta={activo.ubicacion} />
                            </Link>
                        ) : (
                            <Ubicacion ruta={activo.ubicacion} />
                        )}
                    </Campo>
                    <Campo etiqueta="Asignado a">
                        {activo.personaAsignada ? (
                            activo.idPersona ? (
                                <Link to={`/persona/${activo.idPersona}`} className="campo-link">
                                    {activo.personaAsignada}
                                </Link>
                            ) : (
                                activo.personaAsignada
                            )
                        ) : (
                            <span className="vacio">Sin asignar</span>
                        )}
                    </Campo>
                    <Campo etiqueta="Precio unitario">{formatearPrecio(activo.precioUnitario)}</Campo>
                    <Campo etiqueta="Fecha de registro">{formatearFecha(activo.fechaRegistro)}</Campo>
                </dl>
            </Seccion>

            <Seccion titulo="Atributos" cantidad={activo.valores.length}>
                <ListaValores valores={activo.valores} onEditarValor={handleAbrirEditarValor} />
            </Seccion>

            {activo.padre &&(<Seccion titulo="Es componente de">
                <ActivoPadre padre={activo.padre} />
            </Seccion>)}

            <Seccion titulo="Componentes" cantidad={activo.componentes.length}>
                <ListaComponentes componentes={activo.componentes} />
            </Seccion>
            
            <Seccion titulo="Imagen">
                <GaleriaImagenes idActivo={parseInt(id as string, 10)} />
            </Seccion>

            <Seccion titulo="Historial de movimientos">
                <HistorialActivo key={recargaHistorial} idActivo={parseInt(id as string, 10)} />
            </Seccion>

            {/* Modal Editar Activo */}
            <ModalActivo
                abierto={modalEditarAbierto}
                onClose={() => setModalEditarAbierto(false)}
                activoEditando={activo}
                onGuardado={async () => {
                    setModalEditarAbierto(false);
                    await cargar();
                    setRecargaHistorial((n) => n + 1);
                }}
            />
            {/* Modal Nuevo Mantenimiento  <-- AGREGAR */}
            <ModalNuevoMantenimiento
                abierto={modalMantenimientoAbierto}
                onClose={() => setModalMantenimientoAbierto(false)}
                idActivo={activo.idActivo}
                nombreActivo={activo["nombre del activo"]}
                onGuardado={async () => {
                    setModalMantenimientoAbierto(false);
                    await cargar();
                    setRecargaHistorial((n) => n + 1);
                }}
            />
            <ModalQrActivo
                abierto={modalQrAbierto}
                onClose={() => setModalQrAbierto(false)}
                idActivo={activo.idActivo}
                nombreActivo={activo["nombre del activo"]}
                numeroSerie={activo.numeroSerie}
            />
            {/* Modal Editar Valor de Atributo */}
            <Dialog
                open={Boolean(valorEditando)}
                onClose={() => !guardandoValor && setValorEditando(null)}
                fullWidth
                maxWidth="xs"
            >
                <form onSubmit={handleGuardarValor}>
                    <DialogTitle>Editar {valorEditando?.Atributo}</DialogTitle>
                    <DialogContent className="space-y-3 !pt-2">
                        {errorValor && <Alert severity="error">{errorValor}</Alert>}
                        <TextField
                            label={valorEditando?.Atributo || "Valor"}
                            fullWidth
                            autoFocus
                            value={nuevoValorTexto}
                            onChange={(e) => setNuevoValorTexto(e.target.value)}
                        />
                    </DialogContent>
                    <DialogActions className="px-6 pb-4">
                        <Button onClick={() => setValorEditando(null)} disabled={guardandoValor}>
                            Cancelar
                        </Button>
                        <Button type="submit" variant="contained" disabled={guardandoValor}>
                            {guardandoValor ? "Guardando..." : "Guardar"}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>

            {/* Modal Baja Lógica */}
            <Dialog
                open={modalBajaAbierto}
                onClose={() => !procesandoBaja && setModalBajaAbierto(false)}
                fullWidth
                maxWidth="xs"
            >
                <form onSubmit={handleConfirmarBaja}>
                    <DialogTitle>Dar de baja activo</DialogTitle>
                    <DialogContent className="space-y-4 !pt-2">
                        {errorBaja && <Alert severity="error">{errorBaja}</Alert>}
                        <TextField
                            select
                            label="Estado de Baja"
                            fullWidth
                            required
                            value={idEstadoBaja}
                            onChange={(e) => setIdEstadoBaja(e.target.value)}
                        >
                            {estados.map((est) => (
                                <MenuItem key={est.idEstado} value={String(est.idEstado)}>
                                    {est.nombre}
                                </MenuItem>
                            ))}
                        </TextField>
                        <TextField
                            label="Motivo / Comentario"
                            fullWidth
                            multiline
                            rows={2}
                            value={comentarioBaja}
                            onChange={(e) => setComentarioBaja(e.target.value)}
                            placeholder="Ej: Obsolescencia o daño irreparable"
                        />
                    </DialogContent>
                    <DialogActions className="px-6 pb-4">
                        <Button onClick={() => setModalBajaAbierto(false)} disabled={procesandoBaja}>
                            Cancelar
                        </Button>
                        <Button
                            type="submit"
                            variant="contained"
                            color="error"
                            disabled={procesandoBaja}
                        >
                            {procesandoBaja ? "Procesando..." : "Confirmar Baja"}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>
            {/* Modal Alta Lógica / Reactivación */}
            <Dialog
                open={modalAltaAbierto}
                onClose={() => !procesandoAlta && setModalAltaAbierto(false)}
                fullWidth
                maxWidth="xs"
            >
                <form onSubmit={handleConfirmarAlta}>
                    <DialogTitle>Dar de alta activo</DialogTitle>
                    <DialogContent className="space-y-4 !pt-2">
                        {errorAlta && <Alert severity="error">{errorAlta}</Alert>}
                        <TextField
                            select
                            label="Nuevo Estado"
                            fullWidth
                            required
                            value={idEstadoAlta}
                            onChange={(e) => setIdEstadoAlta(e.target.value)}
                        >
                            {estados
                                .filter((est) => !est.nombre.toLowerCase().includes("baja"))
                                .map((est) => (
                                    <MenuItem key={est.idEstado} value={String(est.idEstado)}>
                                        {est.nombre}
                                    </MenuItem>
                                ))}
                        </TextField>
                        <TextField
                            label="Motivo / Comentario"
                            fullWidth
                            multiline
                            rows={2}
                            value={comentarioAlta}
                            onChange={(e) => setComentarioAlta(e.target.value)}
                            placeholder="Ej: Equipo reincorporado al inventario"
                        />
                    </DialogContent>
                    <DialogActions className="px-6 pb-4">
                        <Button onClick={() => setModalAltaAbierto(false)} disabled={procesandoAlta}>
                            Cancelar
                        </Button>
                        <Button
                            type="submit"
                            variant="contained"
                            color="success"
                            disabled={procesandoAlta}
                        >
                            {procesandoAlta ? "Procesando..." : "Confirmar Alta"}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>
        </main>
    );
}
