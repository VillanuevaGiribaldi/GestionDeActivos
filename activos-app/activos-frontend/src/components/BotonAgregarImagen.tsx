
import { useState, useEffect } from "react";
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    IconButton,
    Button,
    Tooltip,
    Box,
    Typography
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import ImageIcon from "@mui/icons-material/Image";

interface Props {
    onChange: (archivo: File) => void | Promise<void>;
}

export default function BotonAgregarImagen({ onChange }: Props) {
    const [open, setOpen] = useState(false);
    const [archivo, setArchivo] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);

    useEffect(() => {
        if (!archivo) {
            setPreview(null);
            return;
        }

        const url = URL.createObjectURL(archivo);
        setPreview(url);

        return () => URL.revokeObjectURL(url);
    }, [archivo]);

    const cerrar = () => {
        setOpen(false);
        setArchivo(null);
    };

    const guardar = async () => {
        if (!archivo) return;

        await onChange(archivo);
        cerrar();
    };

    return (
        <>
            <Tooltip title="Agregar imagen">
                <IconButton
                    onClick={() => setOpen(true)}
                    color="primary"
                    sx={{
                        border: "1px solid",
                        borderColor: "divider",
                        borderRadius: 2,
                        width: 42,
                        height: 42
                    }}
                >
                    <AddIcon />
                </IconButton>
            </Tooltip>

            <Dialog open={open} onClose={cerrar} maxWidth="sm" fullWidth>
                <DialogTitle sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center"
                }}>
                    Agregar imagen

                    <IconButton onClick={cerrar} size="small">
                        <CloseIcon />
                    </IconButton>
                </DialogTitle>

                <DialogContent>
                    <input
                        id="imagen-input"
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file?.type.startsWith("image/")) {
                                setArchivo(file);
                            }
                        }}
                    />

                    <Box
                        onClick={() => document.getElementById("imagen-input")?.click()}
                        sx={{
                            minHeight: 220,
                            border: "2px dashed #cbd5e1",
                            borderRadius: 2,
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: "pointer",
                            bgcolor: "#f8fafc",
                            overflow: "hidden",
                            "&:hover": {
                                bgcolor: "#f1f5f9",
                                borderColor: "#64748b"
                            }
                        }}
                    >
                        {preview ? (
                            <Box
                                component="img"
                                src={preview}
                                alt="Vista previa"
                                sx={{
                                    width: "100%",
                                    maxHeight: 280,
                                    objectFit: "contain",
                                    p: 1
                                }}
                            />
                        ) : (
                            <>
                                <ImageIcon sx={{ fontSize: 50, color: "#64748b" }} />
                                <Typography fontWeight={600}>
                                    Seleccionar imagen
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                    PNG, JPG, JPEG, etc.
                                </Typography>
                            </>
                        )}
                    </Box>

                    {archivo && (
                        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: "block" }}>
                            {archivo.name}
                        </Typography>
                    )}

                    {preview && (
                        <Button
                            size="small"
                            startIcon={<CloudUploadIcon />}
                            onClick={() => document.getElementById("imagen-input")?.click()}
                            sx={{ mt: 1 }}
                        >
                            Cambiar imagen
                        </Button>
                    )}
                </DialogContent>

                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={cerrar} color="inherit">
                        Cancelar
                    </Button>

                    <Button
                        variant="contained"
                        onClick={guardar}
                        disabled={!archivo}
                    >
                        Guardar imagen
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
