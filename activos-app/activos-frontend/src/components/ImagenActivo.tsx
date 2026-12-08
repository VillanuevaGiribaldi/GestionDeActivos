
import { useRef, useState, useEffect } from "react";
import {
    Box,
    Button,
    Typography,
    IconButton,
    Paper
} from "@mui/material";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import DeleteOutlineIcon from "@mui/icons-material/Delete";
import ImageIcon from "@mui/icons-material/Image";

interface SelectorImagenProps {
    onChange: (archivo: File | null) => void;
    imagenInicial?: string | null;
}

export default function SelectorImagen({
    onChange,
    imagenInicial = null
}: SelectorImagenProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [preview, setPreview] = useState<string | null>(imagenInicial);

    useEffect(() => {
        setPreview(imagenInicial);
    }, [imagenInicial]);

    const seleccionarImagen = (archivo?: File) => {
        if (!archivo) return;

        if (!archivo.type.startsWith("image/")) return;

        const url = URL.createObjectURL(archivo);

        setPreview((anterior) => {
            if (anterior?.startsWith("blob:")) {
                URL.revokeObjectURL(anterior);
            }
            return url;
        });

        onChange(archivo);
    };

    const eliminarImagen = () => {
        setPreview(null);
        onChange(null);

        if (inputRef.current) {
            inputRef.current.value = "";
        }
    };

    useEffect(() => {
        return () => {
            if (preview?.startsWith("blob:")) {
                URL.revokeObjectURL(preview);
            }
        };
    }, [preview]);

    return (
        <Box>
            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => seleccionarImagen(e.target.files?.[0])}
            />

            {preview ? (
                <Paper
                    variant="outlined"
                    sx={{
                        position: "relative",
                        width: "100%",
                        maxWidth: 400,
                        borderRadius: 2,
                        overflow: "hidden",
                        bgcolor: "#f8fafc"
                    }}
                >
                    <Box
                        component="img"
                        src={preview}
                        alt="Vista previa"
                        sx={{
                            display: "block",
                            width: "100%",
                            maxHeight: 280,
                            objectFit: "contain"
                        }}
                    />

                    <Box sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        p: 1
                    }}>
                        <Button
                            size="small"
                            startIcon={<CloudUploadIcon />}
                            onClick={() => inputRef.current?.click()}
                        >
                            Cambiar imagen
                        </Button>

                        <IconButton
                            color="error"
                            onClick={eliminarImagen}
                            size="small"
                        >
                            <DeleteOutlineIcon />
                        </IconButton>
                    </Box>
                </Paper>
            ) : (
                <Paper
                    variant="outlined"
                    onClick={() => inputRef.current?.click()}
                    sx={{
                        width: "100%",
                        maxWidth: 400,
                        minHeight: 180,
                        border: "2px dashed #cbd5e1",
                        borderRadius: 2,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        bgcolor: "#f8fafc",
                        color: "#64748b",
                        "&:hover": {
                            bgcolor: "#f1f5f9",
                            borderColor: "#64748b"
                        }
                    }}
                >
                    <ImageIcon sx={{ fontSize: 45, mb: 1 }} />

                    <Typography fontWeight={600}>
                        Seleccionar imagen
                    </Typography>

                    <Typography variant="caption">
                        PNG, JPG, JPEG, etc.
                    </Typography>
                </Paper>
            )}
        </Box>
    );
}
