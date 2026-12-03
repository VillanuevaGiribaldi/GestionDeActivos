import { useEffect, useState } from "react";
import {
    Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions,
    Button, TextField, MenuItem, Alert
} from "@mui/material";
import { crearMantenimiento } from "../assets/services/mantenimientoService";
import { listarProveedores } from "../assets/services/proveedorService";
import { getEstados } from "../assets/services/estadoService";
import type { Proveedor } from "../types/proveedor";
import type { Estado } from "../types/estado";

const hoyISO = () => new Date().toISOString().slice(0, 10);

interface ModalNuevoMantenimientoProps {
    abierto: boolean;
    onClose: () => void;
    onGuardado: () => void;
    idActivo: number;
    nombreActivo: string;
}

export default function ModalNuevoMantenimiento({
    abierto,
    onClose,
    onGuardado,
    idActivo,
    nombreActivo,
}: ModalNuevoMantenimientoProps) {
    const [proveedores, setProveedores] = useState<Proveedor[]>([]);
    const [estados, setEstados] = useState<Estado[]>([]);

    const [idProveedorSel, setIdProveedorSel] = useState("");
    const [fechaEnvio, setFechaEnvio] = useState(hoyISO());
    const [idEstadoReparacion, setIdEstadoReparacion] = useState("");
    const [fallaReportada, setFallaReportada] = useState("");

    const [guardando, setGuardando] = useState(false);
    const [errorForm, setErrorForm] = useState<string | null>(null);

    useEffect(() => {
        if (!abierto) return;

        setIdProveedorSel("");
        setFechaEnvio(hoyISO());
        setFallaReportada("");
        setErrorForm(null);

        const cargarCatalogos = async () => {
            try {
                const [resProv, resEst] = await Promise.all([
                    listarProveedores(),
                    getEstados(),
                ]);

                const listaProv: Proveedor[] = (resProv as any).proveedores || resProv.data || [];
                const listaEst: Estado[] = (resEst as any).estados || resEst.data || [];

                const provActivos = listaProv.filter((p) => p.estado === "A");
                const estActivos = listaEst.filter((e) => e.estado === "A");

                setProveedores(provActivos);
                setEstados(estActivos);

                const estadoRep = estActivos.find((e) =>
                    e.nombre.toLowerCase().includes("reparaci")
                );
                setIdEstadoReparacion(estadoRep ? String(estadoRep.idEstado) : "");
            } catch (err) {
                console.error("Error al cargar catálogos de mantenimiento:", err);
            }
        };

        cargarCatalogos();
    }, [abierto]);

    const handleCerrar = () => {
        if (guardando) return;
        onClose();
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorForm(null);

        if (!idProveedorSel || !fechaEnvio || !idEstadoReparacion || !fallaReportada.trim()) {
            setErrorForm("Todos los campos son obligatorios");
            return;
        }

        setGuardando(true);
        try {
            const respuesta = await crearMantenimiento({
                idActivo,
                idProveedor: parseInt(idProveedorSel, 10),
                fallaReportada: fallaReportada.trim(),
                fechaEnvio,
                idEstadoEnReparacion: parseInt(idEstadoReparacion, 10),
            });

            if (respuesta.error) {
                setErrorForm(respuesta.error);
            } else {
                onGuardado();
            }
        } catch (err) {
            setErrorForm(
                err instanceof Error ? err.message : "No se pudo registrar el mantenimiento"
            );
        } finally {
            setGuardando(false);
        }
    };

    return (
        <Dialog open={abierto} onClose={handleCerrar} fullWidth maxWidth="sm">
            <form onSubmit={handleSubmit}>
                <DialogTitle>Enviar a Mantenimiento</DialogTitle>
                <DialogContent className="space-y-4 !pt-2">
                    {errorForm && <Alert severity="error">{errorForm}</Alert>}

                    <DialogContentText>
                        Activo: <strong>{nombreActivo}</strong>
                    </DialogContentText>

                    <TextField
                        select
                        label="Proveedor / Servicio Técnico"
                        fullWidth
                        required
                        value={idProveedorSel}
                        onChange={(e) => setIdProveedorSel(e.target.value)}
                    >
                        {proveedores.map((p) => (
                            <MenuItem key={p.idProveedor} value={String(p.idProveedor)}>
                                {p.nombre}
                            </MenuItem>
                        ))}
                    </TextField>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                            select
                            label="Estado del Activo en Reparación"
                            fullWidth
                            required
                            value={idEstadoReparacion}
                            onChange={(e) => setIdEstadoReparacion(e.target.value)}
                        >
                            {estados.map((est) => (
                                <MenuItem key={est.idEstado} value={String(est.idEstado)}>
                                    {est.nombre}
                                </MenuItem>
                            ))}
                        </TextField>
                    </div>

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
                </DialogContent>
                <DialogActions className="px-6 pb-4">
                    <Button onClick={handleCerrar} disabled={guardando}>
                        Cancelar
                    </Button>
                    <Button type="submit" variant="contained" color="warning" disabled={guardando}>
                        {guardando ? "Guardando..." : "Enviar a Mantenimiento"}
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    );
}