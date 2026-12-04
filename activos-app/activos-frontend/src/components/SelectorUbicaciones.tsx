
import { useMemo, useState } from "react";
import {
    Box,
    Button,
    Popover,
    List,
    ListItemButton,
    ListItemText,
    ListItemIcon,
    IconButton,
    Typography
} from "@mui/material";

import KeyboardArrowRightIcon from "@mui/icons-material/KeyboardArrowRight";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import type { Ubicacion } from "@/types/ubicacion";

interface Props {
    ubicaciones: Ubicacion[];
    value?: number;
    onChange: (value: number | undefined) => void;
}

export default function SelectorUbicaciones({
    ubicaciones,
    value,
    onChange
}: Props) {

    const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
    const [nivelActual, setNivelActual] = useState<number | null>(null);

    const open = Boolean(anchorEl);

    const ubicacionSeleccionada = ubicaciones.find(
        u => u.idUbicacion === value
    );

    // Ubicaciones correspondientes al nivel actual
    const opciones = useMemo(() => {
        return ubicaciones.filter(
            u => u.idUbicacionPadre === nivelActual
        );
    }, [ubicaciones, nivelActual]);

    // Ubicación padre del nivel actual
    const padreActual = ubicaciones.find(
        u => u.idUbicacion === nivelActual
    );

    const tieneHijos = (id: number) =>
        ubicaciones.some(u => u.idUbicacionPadre === id);

    const abrir = (event: React.MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget);
        setNivelActual(null);
    };

    const cerrar = () => {
        setAnchorEl(null);
        setNivelActual(null);
    };

    const seleccionar = (id: number) => {
        onChange(id);
        value=id
        cerrar();
    };

    const avanzar = (id: number) => {
        setNivelActual(id);
    };

    const retroceder = () => {
        setNivelActual(padreActual?.idUbicacionPadre ?? null);
    };

    return (
        <>
            <Button
                fullWidth
                
                variant="outlined"
                onClick={abrir}
                endIcon={<KeyboardArrowDownIcon />}
                sx={{
                        justifyContent: "space-between",
                        textTransform: "none",
                        height: 40,

                        color: "rgba(0, 0, 0, 0.6)",
                        borderColor: "rgba(0, 0, 0, 0.23)",

                        "&:hover": {
                            borderColor: "rgba(0, 0, 0, 0.87)",
                            backgroundColor: "transparent"
                        },

                        "&:focus": {
                            borderColor: "primary.main"
                        }
                    }}
            >
                {ubicacionSeleccionada?.nombre ?? "Ubicacion"}
            </Button>

            <Popover
                open={open}
                anchorEl={anchorEl}
                onClose={cerrar}
                anchorOrigin={{
                    vertical: "bottom",
                    horizontal: "left"
                }}
                transformOrigin={{
                    vertical: "top",
                    horizontal: "left"
                }}
                slotProps={{
                    paper: {
                        sx: {
                            width: anchorEl?.clientWidth ?? 250,
                            maxHeight: 350,
                            overflowY: "auto"
                        }
                    }
                }}
            >
                {/* Encabezado del nivel */}
                {nivelActual !== null && (
                    <Box
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            borderBottom: 1,
                            borderColor: "divider",
                            px: 1,
                            py: 0.5
                        }}
                    >
                        <IconButton
                            size="small"
                            onClick={retroceder}
                        >
                            <ArrowBackIcon />
                        </IconButton>

                        <Typography >
                            {padreActual?.nombre}
                        </Typography>
                    </Box>
                )}

                <List disablePadding>
                    {opciones.map((ubicacion) => {
                        const tieneSububicaciones = tieneHijos(
                            ubicacion.idUbicacion
                        );

                        return (
                            <ListItemButton
                                key={ubicacion.idUbicacion}
                                onClick={() => seleccionar(ubicacion.idUbicacion)}
                                sx={{
                                    minHeight: 45
                                }}
                            >
                                <ListItemText
                                    primary={ubicacion.nombre}
                                />

                                {tieneSububicaciones && (
                                    <ListItemIcon
                                        sx={{
                                            minWidth: 32,
                                            justifyContent: "center"
                                        }}
                                    >
                                        <IconButton
                                            size="small"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                avanzar(ubicacion.idUbicacion);
                                            }}
                                        >
                                            <KeyboardArrowRightIcon />
                                        </IconButton>
                                    </ListItemIcon>
                                )}
                            </ListItemButton>
                        );
                    })}

                    {opciones.length === 0 && (
                        <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ p: 2 }}
                        >
                            No hay ubicaciones disponibles
                        </Typography>
                    )}
                </List>
            </Popover>
        </>
    );
}
