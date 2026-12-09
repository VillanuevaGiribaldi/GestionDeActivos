
import { useEffect, useState } from 'react';
import {
    Box,
    Typography,
    Paper,
    Skeleton,
    Dialog,
    DialogContent,
    IconButton,
} from '@mui/material';

import { eliminarImagen, listarImagenes, subirImagen } from '../assets/services/imagenService';
import type { Imagen } from '../types/imagen';
import BotonAgregarImagen from './BotonAgregarImagen';
import CloseIcon from '@mui/icons-material/Close';
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';
import Imagenes from '@/pages/Imagenes';

export default function GaleriaImagenes({ idActivo }: { idActivo: number }) {
    const [imagenes, setImagenes] = useState<Imagen[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [imagenSeleccionada, setImagenSeleccionada] = useState<Imagen | null>(null);

    const cargarImagenes = async () => {
        try {
            const respuesta = await listarImagenes({ idActivo });

            if (respuesta.error) {
                setError(respuesta.error);
            } else {
                const data = (respuesta as any).imagenes || respuesta.data || [];
                setImagenes(data);
                setError(null);
            }
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Error al cargar las imágenes'
            );
        }
    };

    const handleSubirImagen = async (archivo: File) => {
        try {
            await subirImagen(idActivo, archivo);
            await cargarImagenes();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Error al subir la imagen'
            );
        }
    };
    const handleEliminarImagen = async () => {
        if (!imagenSeleccionada) return;

        try {
            await eliminarImagen(imagenSeleccionada.idImagen);

            setImagenSeleccionada(null);
            await cargarImagenes();

        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Error al eliminar la imagen'
            );
        }
    };

    useEffect(() => {
        const fetchImagenes = async () => {
            setCargando(true);
            await cargarImagenes();
            setCargando(false);
        };

        if (idActivo) fetchImagenes();
    }, [idActivo]);

    return (
        <Box sx={{ mt: 3, width: '100%' }}>

            {/* Section header */}
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    mb: 2,
                    pb: 1.5,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                }}
            >
                <Typography
                    variant="h6"
                    sx={{
                        fontWeight: "normal",
                        color: "text.primary"
                    }}
                    
                >
                    Registro Fotográfico
                </Typography>

                <BotonAgregarImagen
                    onChange={ (archivo: File)=>{
                        handleSubirImagen(archivo)
                        cargarImagenes()
                    }}
                />
            </Box>

            {/* Loading */}
            {cargando && (
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: {
                            xs: 'repeat(2, 1fr)',
                            sm: 'repeat(3, 1fr)',
                            md: 'repeat(4, 1fr)',
                            lg: 'repeat(5, 1fr)',
                        },
                        gap: 2,
                    }}
                >
                    {Array.from({ length: 4 }).map((_, index) => (
                        <Skeleton
                            key={index}
                            variant="rounded"
                            width="100%"
                            sx={{ aspectRatio: '1 / 1' }}
                        />
                    ))}
                </Box>
            )}

            {/* Error */}
            {!cargando && error && (
                <Typography color="error" variant="body2">
                    {error}
                </Typography>
            )}

            {/* Empty state */}
            {!cargando && !error && imagenes.length === 0 && (
                <Paper
                    variant="outlined"
                    sx={{
                        py: 5,
                        px: 2,
                        textAlign: 'center',
                        bgcolor: 'grey.50',
                        borderStyle: 'dashed',
                    }}
                >
                    <Typography color="text.secondary" variant="body2">
                        No hay imágenes registradas para este activo.
                    </Typography>
                </Paper>
            )}

            {/* Image grid */}
            {!cargando && !error && imagenes.length > 0 && (
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: {
                            xs: 'repeat(2, minmax(0, 1fr))',
                            sm: 'repeat(3, minmax(0, 1fr))',
                            md: 'repeat(4, minmax(0, 1fr))',
                            lg: 'repeat(5, minmax(0, 1fr))',
                        },
                        gap: 2,
                    }}
                >
                    {imagenes.map((img) => (
                        <Paper
                            key={img.idImagen}
                            elevation={1}
                            onClick={() => setImagenSeleccionada(img)}
                            sx={{
                                overflow: 'hidden',
                                borderRadius: 2,
                                cursor: 'pointer',
                                transition: 'box-shadow 0.2s, transform 0.2s',
                                '&:hover': {
                                    boxShadow: 4,
                                    transform: 'translateY(-2px)',
                                },
                            }}
                        >
                            <Box
                                sx={{
                                    width: '100%',
                                    aspectRatio: '1 / 1',
                                    bgcolor: 'grey.100',
                                    overflow: 'hidden',
                                }}
                            >
                                <Box
                                    component="img"
                                    src={img.ruta}
                                    alt={img.descripcion || `Imagen ${img.idImagen}`}
                                    sx={{
                                        width: '100%',
                                        height: '100%',
                                        objectFit: 'cover',
                                        display: 'block',
                                    }}
                                />
                            </Box>
                        </Paper>
                    ))}
                </Box>
            )}
            <Dialog
                open={Boolean(imagenSeleccionada)}
                onClose={() => setImagenSeleccionada(null)}
                maxWidth="lg"
                fullWidth
                slotProps={{
                    paper: {
                        sx: {
                            bgcolor: ' #1e293bea',
                            overflow: 'hidden',
                        },
                    },
                }}
            >
                <DialogContent
                    sx={{
                        p: 1,
                        position: 'relative',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        minHeight: 200,
                    }}
                >
                    <IconButton
                        onClick={() => setImagenSeleccionada(null)}
                        sx={{
                            position: 'absolute',
                            top: 12,
                            right: 12,
                            zIndex: 1,
                            color: 'white',
                            bgcolor:' #1e293b6e',
                            '&:hover': {
                                bgcolor: ' #1e293b6e',
                            },
                        }}
                    >
                        <CloseIcon />
                    </IconButton>

                    {imagenSeleccionada && (
                        <Box
                            component="img"
                            src={imagenSeleccionada.ruta}
                            alt={imagenSeleccionada.descripcion || 'Vista previa'}
                            sx={{
                                display: 'block',
                                maxWidth: '100%',
                                maxHeight: '85vh',
                                objectFit: 'contain',
                                bgcolor:' #1e293b6e'
                            }}
                        />
                    )}
                    <IconButton
                        onClick={handleEliminarImagen}
                        sx={{
                            position: 'absolute',
                            top: 12,
                            left: 12,
                            zIndex: 1,
                            color: 'white',
                            bgcolor:' #1e293b6e',
                            '&:hover': {
                                bgcolor: ' #1e293b6e',
                            },
                        }}
                    >
                        <DeleteForeverIcon />
                    </IconButton>
                </DialogContent>
            </Dialog>
        </Box>
    );
}
