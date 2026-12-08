import { useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Typography,
    Box,
    IconButton,
    Tooltip,
} from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import PrintIcon from "@mui/icons-material/Print";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckIcon from "@mui/icons-material/Check";

interface ModalQrActivoProps {
    abierto: boolean;
    onClose: () => void;
    idActivo: number;
    nombreActivo: string;
    numeroSerie?: string | null;
}

export default function ModalQrActivo({
    abierto,
    onClose,
    idActivo,
    nombreActivo,
    numeroSerie,
}: ModalQrActivoProps) {
    const qrWrapperRef = useRef<HTMLDivElement>(null);
    const [copiado, setCopiado] = useState(false);

    const baseUrl = (import.meta.env.VITE_PUBLIC_URL || window.location.origin).replace(/\/$/, "");
    const urlActivo = `${baseUrl}/activo/${idActivo}`;

    const obtenerCanvas = () => qrWrapperRef.current?.querySelector("canvas") ?? null;

    const handleCopiarUrl = async () => {
        try {
            await navigator.clipboard.writeText(urlActivo);
            setCopiado(true);
            setTimeout(() => setCopiado(false), 2000);
        } catch (err) {
            console.error("No se pudo copiar la URL:", err);
        }
    };

    const handleDescargarPng = () => {
        const qrCanvas = obtenerCanvas();
        if (!qrCanvas) return;

        // Armamos un canvas con la etiqueta completa (fondo blanco + QR + datos del activo)
        const padding = 24;
        const ancho = qrCanvas.width + padding * 2;
        const altoTexto = numeroSerie ? 68 : 48;
        const alto = qrCanvas.height + padding * 2 + altoTexto;

        const etiquetaCanvas = document.createElement("canvas");
        etiquetaCanvas.width = ancho;
        etiquetaCanvas.height = alto;

        const ctx = etiquetaCanvas.getContext("2d");
        if (!ctx) return;

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, ancho, alto);
        ctx.drawImage(qrCanvas, padding, padding);

        ctx.fillStyle = "#111827";
        ctx.textAlign = "center";
        ctx.font = "bold 16px sans-serif";
        ctx.fillText(nombreActivo, ancho / 2, qrCanvas.height + padding + 24);

        ctx.fillStyle = "#4b5563";
        ctx.font = "13px sans-serif";
        const lineaInferior = numeroSerie
            ? `S/N: ${numeroSerie} · ID #${idActivo}`
            : `ID #${idActivo}`;
        ctx.fillText(lineaInferior, ancho / 2, qrCanvas.height + padding + 46);

        const enlace = document.createElement("a");
        enlace.href = etiquetaCanvas.toDataURL("image/png");
        enlace.download = `QR-${nombreActivo.replace(/[^a-zA-Z0-9_-]/g, "_")}.png`;
        enlace.click();
    };

    const handleImprimir = () => {
        const qrCanvas = obtenerCanvas();
        if (!qrCanvas) return;

        const dataUrl = qrCanvas.toDataURL("image/png");
        const ventana = window.open("", "_blank", "width=420,height=520");
        if (!ventana) return;

        ventana.document.write(`
            <!DOCTYPE html>
            <html lang="es">
            <head>
                <meta charset="UTF-8" />
                <title>Etiqueta QR - ${nombreActivo}</title>
                <style>
                    body {
                        margin: 0;
                        padding: 24px;
                        display: flex;
                        justify-content: center;
                        align-items: center;
                        font-family: system-ui, -apple-system, sans-serif;
                    }
                    .etiqueta {
                        border: 1px dashed #9ca3af;
                        border-radius: 8px;
                        padding: 16px 20px;
                        text-align: center;
                        width: 240px;
                    }
                    .etiqueta img {
                        width: 180px;
                        height: 180px;
                        display: block;
                        margin: 0 auto 10px;
                    }
                    .nombre {
                        font-size: 16px;
                        font-weight: 700;
                        color: #111827;
                        margin: 0 0 4px;
                        word-break: break-word;
                    }
                    .meta {
                        font-size: 12px;
                        color: #4b5563;
                        margin: 0;
                    }
                    @media print {
                        body { padding: 0; }
                        .etiqueta { border: 1px solid #d1d5db; }
                    }
                </style>
            </head>
            <body>
                <div class="etiqueta">
                    <img src="${dataUrl}" alt="Código QR de ${nombreActivo}" />
                    <p class="nombre">${nombreActivo}</p>
                    <p class="meta">
                        ${numeroSerie ? `S/N: ${numeroSerie} · ` : ""}ID #${idActivo}
                    </p>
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
        <Dialog open={abierto} onClose={onClose} fullWidth maxWidth="xs">
            <DialogTitle>Código QR del Activo</DialogTitle>
            <DialogContent className="flex flex-col items-center gap-3 !pt-3">
                <Box
                    ref={qrWrapperRef}
                    sx={{
                        p: 2,
                        bgcolor: "#ffffff",
                        border: "1px solid #e5e7eb",
                        borderRadius: 2,
                        display: "inline-flex",
                    }}
                >
                    <QRCodeCanvas
                        value={urlActivo}
                        size={200}
                        level="M"
                        marginSize={2}
                    />
                </Box>

                <Box sx={{ textAlign: "center" }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                        {nombreActivo}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        {numeroSerie ? `S/N: ${numeroSerie} · ` : ""}ID #{idActivo}
                    </Typography>
                </Box>

                <Box
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 0.5,
                        bgcolor: "#f3f4f6",
                        px: 1.5,
                        py: 0.5,
                        borderRadius: 1,
                        maxWidth: "100%",
                    }}
                >
                    <Typography
                        variant="caption"
                        color="text.secondary"
                        noWrap
                        sx={{ maxWidth: 260 }}
                    >
                        {urlActivo}
                    </Typography>
                    <Tooltip title={copiado ? "¡Copiado!" : "Copiar enlace"}>
                        <IconButton size="small" onClick={handleCopiarUrl}>
                            {copiado ? (
                                <CheckIcon fontSize="inherit" color="success" />
                            ) : (
                                <ContentCopyIcon fontSize="inherit" />
                            )}
                        </IconButton>
                    </Tooltip>
                </Box>
            </DialogContent>
            <DialogActions className="px-6 pb-4">
                <Button onClick={onClose}>Cerrar</Button>
                <Button
                    variant="outlined"
                    startIcon={<DownloadIcon />}
                    onClick={handleDescargarPng}
                >
                    PNG
                </Button>
                <Button
                    variant="contained"
                    startIcon={<PrintIcon />}
                    onClick={handleImprimir}
                >
                    Imprimir
                </Button>
            </DialogActions>
        </Dialog>
    );
}