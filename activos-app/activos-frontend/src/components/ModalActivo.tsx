import { useEffect, useState } from "react";
import {
    Dialog, DialogTitle, DialogContent, DialogActions,
    Button, TextField, MenuItem, Alert, Divider, Typography
} from "@mui/material";
import { crearActivo, modificarActivo } from "../assets/services/activoService";
import { listarTipos } from "../assets/services/tipoService";
import { listarMarcas } from "../assets/services/marcaService";
import { listarUbicaciones } from "../assets/services/ubicacionService";
import { getEstados } from "../assets/services/estadoService";
import { listarPersonas } from "../assets/services/personaService";
import { listarFacturas } from "../assets/services/facturaService";
import { listarAtributos } from "../assets/services/atributoService";
import { buscarActivos } from "../assets/services/busquedaService";
import type { Activo } from "../types/activo";
import type { Tipo } from "../types/tipo";
import type { Marca } from "../types/marca";
import type { Ubicacion } from "../types/ubicacion";
import type { Estado } from "../types/estado";
import type { Persona } from "../types/persona";
import type { Factura } from "../types/factura";
import type { Atributo } from "../types/atributo";
import type { ActivoAvanzado } from "../types/activoAvanzado";

interface ModalActivoProps {
    abierto: boolean;
    onClose: () => void;
    onGuardado: (idNuevo?: number) => void;
    activoEditando?: Activo | null;
}

export default function ModalActivo({
    abierto,
    onClose,
    onGuardado,
    activoEditando = null,
}: ModalActivoProps) {
    // Catálogos
    const [tipos, setTipos] = useState<Tipo[]>([]);
    const [marcas, setMarcas] = useState<Marca[]>([]);
    const [ubicaciones, setUbicaciones] = useState<Ubicacion[]>([]);
    const [estados, setEstados] = useState<Estado[]>([]);
    const [personas, setPersonas] = useState<Persona[]>([]);
    const [facturas, setFacturas] = useState<Factura[]>([]);
    const [activosPadre, setActivosPadre] = useState<ActivoAvanzado[]>([]);

    // Campos base
    const [nombre, setNombre] = useState("");
    const [idTipo, setIdTipo] = useState("");
    const [idMarca, setIdMarca] = useState("");
    const [idUbicacion, setIdUbicacion] = useState("");
    const [idEstado, setIdEstado] = useState("");
    const [idPersona, setIdPersona] = useState("");
    const [idFactura, setIdFactura] = useState("");
    const [compone, setCompone] = useState("");
    const [modelo, setModelo] = useState("");
    const [numeroSerie, setNumeroSerie] = useState("");
    const [precioUnitario, setPrecioUnitario] = useState("");

    // Atributos dinámicos (solo al crear; al editar se gestionan con PUT /:id/valor)
    const [atributosTipo, setAtributosTipo] = useState<Atributo[]>([]);
    const [valoresAtributos, setValoresAtributos] = useState<Record<string, string>>({});
    const [cargandoAtributos, setCargandoAtributos] = useState(false);

    const [guardando, setGuardando] = useState(false);
    const [errorForm, setErrorForm] = useState<string | null>(null);

    // Cargar catálogos cada vez que se abre el modal
    useEffect(() => {
        if (!abierto) return;

        const cargarCatalogos = async () => {
            try {
                const [rTipos, rMarcas, rUbic, rEst, rPers, rFact, rAct] = await Promise.all([
                    listarTipos({ estado: "A" }),
                    listarMarcas({ estado: "A" }),
                    listarUbicaciones({ estado: "A" }),
                    getEstados({ estado: "A" }),
                    listarPersonas({ estado: "A" }),
                    listarFacturas({ estado: "A" }),
                    buscarActivos({ limit: 200 }),
                ]);

                setTipos((rTipos as any).tipos || rTipos.data || []);
                setMarcas((rMarcas as any).marcas || rMarcas.data || []);
                setUbicaciones((rUbic as any).ubicaciones || rUbic.data || []);
                setEstados((rEst as any).estados || rEst.data || []);
                setPersonas((rPers as any).personas || rPers.data || []);
                setFacturas((rFact as any).facturas || rFact.data || []);
                setActivosPadre((rAct as any).activos || rAct.data || []);
            } catch (err) {
                console.error("Error cargando catálogos:", err);
            }
        };

        cargarCatalogos();
    }, [abierto]);

    // Inicializar valores del formulario al abrir
    useEffect(() => {
        if (!abierto) return;
        setErrorForm(null);

        if (activoEditando) {
            setNombre(activoEditando["nombre del activo"] || "");
            setIdTipo(String(activoEditando.idTipo));
            setIdMarca(String(activoEditando.idMarca));
            setIdUbicacion(String(activoEditando.idUbicacion));
            setIdEstado(String(activoEditando.idEstado));
            setIdPersona(
                activoEditando.idPersona !== undefined && activoEditando.idPersona !== null
                    ? String(activoEditando.idPersona)
                    : ""
            );
            setIdFactura(
                activoEditando.idFactura !== undefined && activoEditando.idFactura !== null
                    ? String(activoEditando.idFactura)
                    : ""
            );
            setCompone(
                activoEditando.compone !== undefined && activoEditando.compone !== null
                    ? String(activoEditando.compone)
                    : ""
            );
            setModelo(activoEditando.modelo || "");
            setNumeroSerie(activoEditando.numeroSerie || "");
            setPrecioUnitario(
                activoEditando.precioUnitario !== null && activoEditando.precioUnitario !== undefined
                    ? String(activoEditando.precioUnitario)
                    : ""
            );
            setAtributosTipo([]);
            setValoresAtributos({});
        } else {
            setNombre("");
            setIdTipo("");
            setIdMarca("");
            setIdUbicacion("");
            setIdEstado("");
            setIdPersona("");
            setIdFactura("");
            setCompone("");
            setModelo("");
            setNumeroSerie("");
            setPrecioUnitario("");
            setAtributosTipo([]);
            setValoresAtributos({});
        }
    }, [abierto, activoEditando]);

    // Cargar atributos dinámicos al elegir Tipo en modo creación
    useEffect(() => {
        if (!abierto || activoEditando || !idTipo) {
            setAtributosTipo([]);
            setValoresAtributos({});
            return;
        }

        const cargarAtributos = async () => {
            setCargandoAtributos(true);
            try {
                const res = await listarAtributos(parseInt(idTipo, 10));
                const lista: Atributo[] = (res as any).atributos || res.data || [];
                setAtributosTipo(lista);

                const iniciales: Record<string, string> = {};
                lista.forEach((atr) => {
                    iniciales[String(atr.idAtributo)] = atr.porDefecto ?? "";
                });
                setValoresAtributos(iniciales);
            } catch (err) {
                console.error("Error al cargar atributos del tipo:", err);
                setAtributosTipo([]);
            } finally {
                setCargandoAtributos(false);
            }
        };

        cargarAtributos();
    }, [abierto, activoEditando, idTipo]);

    const handleCerrar = () => {
        if (guardando) return;
        onClose();
    };

    const handleGuardar = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorForm(null);

        if (!nombre.trim() || !idTipo || !idMarca || !idUbicacion || !idEstado) {
            setErrorForm("Nombre, Tipo, Marca, Ubicación y Estado son obligatorios");
            return;
        }

        const precioNum = precioUnitario.trim() !== "" ? parseFloat(precioUnitario) : null;
        if (precioNum !== null && (isNaN(precioNum) || precioNum < 0)) {
            setErrorForm("El precio unitario debe ser un número mayor o igual a 0");
            return;
        }

        const basePayload = {
            nombre: nombre.trim(),
            idTipo: parseInt(idTipo, 10),
            idMarca: parseInt(idMarca, 10),
            idUbicacion: parseInt(idUbicacion, 10),
            idEstado: parseInt(idEstado, 10),
            idPersona: idPersona ? parseInt(idPersona, 10) : null,
            idFactura: idFactura ? parseInt(idFactura, 10) : null,
            compone: compone ? parseInt(compone, 10) : null,
            modelo: modelo.trim() || null,
            numeroSerie: numeroSerie.trim() || null,
            precioUnitario: precioNum,
        };

        setGuardando(true);
        try {
            if (activoEditando) {
                const res = await modificarActivo(activoEditando.idActivo, basePayload);
                if (res.error) {
                    setErrorForm(res.error);
                } else {
                    onGuardado(activoEditando.idActivo);
                }
            } else {
                // Filtramos atributos vacíos para no enviar strings en blanco en campos opcionales
                const atributosFiltrados: Record<string, string> = {};
                for (const atr of atributosTipo) {
                    const val = (valoresAtributos[String(atr.idAtributo)] || "").trim();
                    if (atr.obligatorio && !val) {
                        setErrorForm(`El atributo obligatorio "${atr.nombre}" no puede estar vacío`);
                        setGuardando(false);
                        return;
                    }
                    if (val !== "") {
                        atributosFiltrados[String(atr.idAtributo)] = val;
                    }
                }

                const res = await crearActivo({
                    ...basePayload,
                    valoresAtributos: atributosFiltrados,
                });

                if (res.error) {
                    setErrorForm(res.error);
                } else {
                    onGuardado((res as any).idActivo);
                }
            }
        } catch (err) {
            setErrorForm(
                err instanceof Error
                    ? err.message
                    : activoEditando
                        ? "No se pudo modificar el activo"
                        : "No se pudo crear el activo"
            );
        } finally {
            setGuardando(false);
        }
    };

    const padresDisponibles = activosPadre.filter(
        (a) => a.idActivo !== activoEditando?.idActivo
    );

    return (
        <Dialog open={abierto} onClose={handleCerrar} fullWidth maxWidth="md">
            <form onSubmit={handleGuardar}>
                <DialogTitle>
                    {activoEditando
                        ? `Editar Activo #${activoEditando.idActivo}`
                        : "Nuevo Activo"}
                </DialogTitle>
                <DialogContent className="space-y-4 !pt-2">
                    {errorForm && <Alert severity="error">{errorForm}</Alert>}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <TextField
                            label="Nombre del Activo"
                            fullWidth
                            required
                            autoFocus
                            value={nombre}
                            onChange={(e) => setNombre(e.target.value)}
                            placeholder="Ej: NB-IT-002"
                        />
                        <TextField
                            select
                            label="Tipo"
                            fullWidth
                            required
                            value={idTipo}
                            onChange={(e) => setIdTipo(e.target.value)}
                            disabled={Boolean(activoEditando)}
                            helperText={activoEditando ? "El tipo no se cambia desde aquí" : ""}
                        >
                            {tipos.map((t) => (
                                <MenuItem key={t.idTipo} value={String(t.idTipo)}>
                                    {t.nombre}
                                </MenuItem>
                            ))}
                        </TextField>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <TextField
                            select
                            label="Marca"
                            fullWidth
                            required
                            value={idMarca}
                            onChange={(e) => setIdMarca(e.target.value)}
                        >
                            {marcas.map((m) => (
                                <MenuItem key={m.idMarca} value={String(m.idMarca)}>
                                    {m.nombre}
                                </MenuItem>
                            ))}
                        </TextField>
                        <TextField
                            label="Modelo"
                            fullWidth
                            value={modelo}
                            onChange={(e) => setModelo(e.target.value)}
                            placeholder="Ej: Latitude 5420"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <TextField
                            label="Número de Serie"
                            fullWidth
                            value={numeroSerie}
                            onChange={(e) => setNumeroSerie(e.target.value)}
                            placeholder="Ej: DELL-NB-002"
                        />
                        <TextField
                            label="Precio Unitario"
                            type="number"
                            fullWidth
                            value={precioUnitario}
                            onChange={(e) => setPrecioUnitario(e.target.value)}
                            slotProps={{ htmlInput: { step: "0.01", min: "0" } }}
                            placeholder="Ej: 850.00"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <TextField
                            select
                            label="Ubicación"
                            fullWidth
                            required
                            value={idUbicacion}
                            onChange={(e) => setIdUbicacion(e.target.value)}
                        >
                            {ubicaciones.map((u) => (
                                <MenuItem key={u.idUbicacion} value={String(u.idUbicacion)}>
                                    {u.nombre}
                                    {u.nombreUbicacionPadre ? ` (${u.nombreUbicacionPadre})` : ""}
                                </MenuItem>
                            ))}
                        </TextField>
                        <TextField
                            select
                            label="Estado"
                            fullWidth
                            required
                            value={idEstado}
                            onChange={(e) => setIdEstado(e.target.value)}
                        >
                            {estados.map((est) => (
                                <MenuItem key={est.idEstado} value={String(est.idEstado)}>
                                    {est.nombre}
                                </MenuItem>
                            ))}
                        </TextField>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <TextField
                            select
                            label="Asignado a (opcional)"
                            fullWidth
                            value={idPersona}
                            onChange={(e) => setIdPersona(e.target.value)}
                        >
                            <MenuItem value="">
                                <em>Sin asignar</em>
                            </MenuItem>
                            {personas.map((p) => (
                                <MenuItem key={p.idPersona} value={String(p.idPersona)}>
                                    {p.nombre} {p.apellido}
                                </MenuItem>
                            ))}
                        </TextField>

                        <TextField
                            select
                            label="Factura (opcional)"
                            fullWidth
                            value={idFactura}
                            onChange={(e) => setIdFactura(e.target.value)}
                        >
                            <MenuItem value="">
                                <em>Sin factura</em>
                            </MenuItem>
                            {facturas.map((f) => (
                                <MenuItem key={f.idFactura} value={String(f.idFactura)}>
                                    {f.numero || `Factura #${f.idFactura}`}
                                    {f.nombreProveedor ? ` — ${f.nombreProveedor}` : ""}
                                </MenuItem>
                            ))}
                        </TextField>

                        <TextField
                            select
                            label="Compone a (opcional)"
                            fullWidth
                            value={compone}
                            onChange={(e) => setCompone(e.target.value)}
                        >
                            <MenuItem value="">
                                <em>Ninguno (Equipo independiente)</em>
                            </MenuItem>
                            {padresDisponibles.map((a) => (
                                <MenuItem key={a.idActivo} value={String(a.idActivo)}>
                                    {a.nombreActivo} ({a.tipo})
                                </MenuItem>
                            ))}
                        </TextField>
                    </div>

                    {/* Sección dinámica de Atributos EAV al crear */}
                    {!activoEditando && idTipo && (
                        <>
                            <Divider className="!my-4" />
                            <Typography variant="subtitle1" fontWeight={600}>
                                Atributos del Tipo seleccionado
                            </Typography>

                            {cargandoAtributos ? (
                                <Typography variant="body2" color="text.secondary">
                                    Cargando plantilla de atributos...
                                </Typography>
                            ) : atributosTipo.length === 0 ? (
                                <Typography variant="body2" color="text.secondary">
                                    Este tipo no tiene atributos personalizados definidos.
                                </Typography>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {atributosTipo.map((atr) => (
                                        <TextField
                                            key={atr.idAtributo}
                                            label={atr.nombre}
                                            fullWidth
                                            required={Boolean(atr.obligatorio)}
                                            value={valoresAtributos[String(atr.idAtributo)] ?? ""}
                                            onChange={(e) =>
                                                setValoresAtributos((prev) => ({
                                                    ...prev,
                                                    [String(atr.idAtributo)]: e.target.value,
                                                }))
                                            }
                                            placeholder={atr.porDefecto ? `Ej: ${atr.porDefecto}` : ""}
                                        />
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </DialogContent>
                <DialogActions className="px-6 pb-4">
                    <Button onClick={handleCerrar} disabled={guardando}>
                        Cancelar
                    </Button>
                    <Button type="submit" variant="contained" disabled={guardando}>
                        {guardando
                            ? "Guardando..."
                            : activoEditando
                                ? "Guardar Cambios"
                                : "Crear Activo"}
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    );
}
