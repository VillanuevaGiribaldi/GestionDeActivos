import { useEffect, useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Box,
    Typography,
    Checkbox,
    FormControlLabel,
    TextField,
    MenuItem,
    Alert,
} from "@mui/material";
import PrintIcon from "@mui/icons-material/Print";
import type { ActivoAvanzado } from "../types/activoAvanzado";

interface ModalQrMasivoProps {
    abierto: boolean;
    onClose: () => void;
    activos: ActivoAvanzado[];
}

const escaparHtml = (texto: string) =>
    texto
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

export default function ModalQrMasivo({
    abierto,
    onClose,
    activos,
}: ModalQrMasivoProps) {
    const contenedorRef = useRef<HTMLDivElement>(null);
    const [seleccionados, setSeleccionados] = useState<Set<number>>(new Set());
    const [columnas, setColumnas] = useState<number>(3);

    const baseUrl = (
        import.meta.env.VITE_PUBLIC_URL || window.location.origin
    ).replace(/\/$/, "");

    // Al abrir el modal, selecciona todos los activos visibles por defecto
    useEffect(() => {
        if (abierto) {
            setSeleccionados(new Set(activos.map((a) => a.idActivo)));
        }
    }, [abierto, activos]);

    const todosSeleccionados =
        activos.length > 0 && seleccionados.size === activos.length;

    const algunosSeleccionados =
        seleccionados.size > 0 && seleccionados.size < activos.length;

    const handleToggleTodos = () => {
        if (todosSeleccionados) {
            setSeleccionados(new Set());
        } else {
            setSeleccionados(new Set(activos.map((a) => a.idActivo)));
        }
    };

    const handleToggleUno = (idActivo: number) => {
        setSeleccionados((prev) => {
            const nuevo = new Set(prev);
            if (nuevo.has(idActivo)) {
                nuevo.delete(idActivo);
            } else {
                nuevo.add(idActivo);
            }
            return nuevo;
        });
    };

    const handleImprimirLote = () => {
        if (!contenedorRef.current || seleccionados.size === 0) return;

        const activosAImprimir = activos.filter((a) =>
            seleccionados.has(a.idActivo)
        );

        const bloquesHtml = activosAImprimir
            .map((activo) => {
                const canvas = contenedorRef.current?.querySelector<HTMLCanvasElement>(
                    `canvas[data-qr-id="${activo.idActivo}"]`
                );
                if (!canvas) return "";

                const dataUrl = canvas.toDataURL("image/png");
                const nombre = escaparHtml(activo.nombreActivo);
                const meta = activo.numeroSerie
                    ? `S/N: ${escaparHtml(activo.numeroSerie)} · ID #${activo.idActivo}`
                    : `ID #${activo.idActivo}`;

                return `
                    <div class="etiqueta">
                        <img src="${dataUrl}" alt="QR ${nombre}" />
                        <p class="nombre">${nombre}</p>
                        <p class="meta">${meta}</p>
                    </div>
                `;
            })
            .join("");

        const ventana = window.open("", "_blank", "width=900,height=700");
        if (!ventana) return;

        const tamanoQr = columnas === 4 ? 120 : 145;

        ventana.document.write(`
            <!DOCTYPE html>
            <html lang="es">
            <head>
                <meta charset="UTF-8" />
                <title>Etiquetas QR (${activosAImprimir.length} activos)</title>
                <style>
                    @page {
                        size: A4;
                        margin: 10mm;
                    }
                    * {
                        box-sizing: border-box;
                    }
                    body {
                        margin: 0;
                        padding: 12px;
                        font-family: system-ui, -apple-system, sans-serif;
                        color: #111827;
                    }
                    .grilla {
                        display: grid;
                        grid-template-columns: repeat(${columnas}, 1fr);
                        gap: 10px;
                    }
                    .etiqueta {
                        border: 1px dashed #9ca3af;
                        border-radius: 6px;
                        padding: 10px 8px;
                        text-align: center;
                        break-inside: avoid;
                        page-break-inside: avoid;
                    }
                    .etiqueta img {
                        width: ${tamanoQr}px;
                        height: ${tamanoQr}px;
                        display: block;
                        margin: 0 auto 6px;
                    }
                    .nombre {
                        font-size: 13px;
                        font-weight: 700;
                        margin: 0 0 2px;
                        word-break: break-word;
                    }
                    .meta {
                        font-size: 11px;
                        color: #4b5563;
                        margin: 0;
                        word-break: break-word;
                    }
                    @media print {
                        body { padding: 0; }
                        .etiqueta { border: 1px solid #d1d5db; }
                    }
                </style>
            </head>
            <body>
                <div class="grilla">
                    ${bloquesHtml}
                </div>
                <script>
                    window.onload = function() {
                        window.print();
                        window.onafterprint = function() { window.close(); };
                    };
                </script>
            </body>
            </html>
        `);
        ventana.document.close();
    };

    return (
        <Dialog open={abierto} onClose={onClose} fullWidth maxWidth="md">
            <DialogTitle>
                Impresión masiva de códigos QR ({seleccionados.size} de {activos.length})
            </DialogTitle>

            <DialogContent dividers>
                {activos.length === 0 ? (
                    <Alert severity="info">
                        No hay activos en el resultado actual para generar etiquetas.
                    </Alert>
                ) : (
                    <>
                        <Box
                            sx={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                flexWrap: "wrap",
                                gap: 2,
                                mb: 2,
                            }}
                        >
                            <FormControlLabel
                                control={
                                    <Checkbox
                                        checked={todosSeleccionados}
                                        indeterminate={algunosSeleccionados}
                                        onChange={handleToggleTodos}
                                    />
                                }
                                label={
                                    todosSeleccionados
                                        ? "Deseleccionar todos"
                                        : "Seleccionar todos"
                                }
                            />

                            <TextField
                                select
                                size="small"
                                label="Etiquetas por fila (A4)"
                                value={columnas}
                                onChange={(e) => setColumnas(Number(e.target.value))}
                                sx={{ minWidth: 190 }}
                            >
                                <MenuItem value={2}>2 por fila (Grandes)</MenuItem>
                                <MenuItem value={3}>3 por fila (Estándar)</MenuItem>
                                <MenuItem value={4}>4 por fila (Compactas)</MenuItem>
                            </TextField>
                        </Box>

                        <Box
                            ref={contenedorRef}
                            sx={{
                                display: "grid",
                                gridTemplateColumns:
                                    "repeat(auto-fill, minmax(175px, 1fr))",
                                gap: 2,
                                maxHeight: "55vh",
                                overflowY: "auto",
                                p: 0.5,
                            }}
                        >
                            {activos.map((activo) => {
                                const marcado = seleccionados.has(activo.idActivo);
                                const urlActivo = `${baseUrl}/activo/${activo.idActivo}`;

                                return (
                                    <Box
                                        key={activo.idActivo}
                                        onClick={() => handleToggleUno(activo.idActivo)}
                                        sx={{
                                            position: "relative",
                                            border: "1px solid",
                                            borderColor: marcado
                                                ? "primary.main"
                                                : "#e5e7eb",
                                            bgcolor: marcado ? "#f8fafc" : "#ffffff",
                                            opacity: marcado ? 1 : 0.5,
                                            borderRadius: 2,
                                            p: 1.5,
                                            display: "flex",
                                            flexDirection: "column",
                                            alignItems: "center",
                                            gap: 1,
                                            cursor: "pointer",
                                            transition: "all 0.15s ease",
                                        }}
                                    >
                                        <Checkbox
                                            size="small"
                                            checked={marcado}
                                            onClick={(e) => e.stopPropagation()}
                                            onChange={() =>
                                                handleToggleUno(activo.idActivo)
                                            }
                                            sx={{
                                                position: "absolute",
                                                top: 4,
                                                right: 4,
                                                p: 0.5,
                                            }}
                                        />

                                        <QRCodeCanvas
                                            value={urlActivo}
                                            size={120}
                                            level="M"
                                            marginSize={2}
                                            data-qr-id={activo.idActivo}
                                        />

                                        <Box sx={{ textAlign: "center", width: "100%" }}>
                                            <Typography
                                                variant="body2"
                                                noWrap
                                                sx={{ fontWeight: 700 }}
                                            >
                                                {activo.nombreActivo}
                                            </Typography>
                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                                noWrap
                                                sx={{ display: "block" }}
                                            >
                                                {activo.numeroSerie
                                                    ? `S/N: ${activo.numeroSerie}`
                                                    : `ID #${activo.idActivo}`}
                                            </Typography>
                                        </Box>
                                    </Box>
                                );
                            })}
                        </Box>
                    </>
                )}
            </DialogContent>

            <DialogActions sx={{ px: 3, pb: 2 }}>
                <Button onClick={onClose}>Cancelar</Button>
                <Button
                    variant="contained"
                    startIcon={<PrintIcon />}
                    disabled={seleccionados.size === 0}
                    onClick={handleImprimirLote}
                >
                    Imprimir ({seleccionados.size})
                </Button>
            </DialogActions>
        </Dialog>
    );
}