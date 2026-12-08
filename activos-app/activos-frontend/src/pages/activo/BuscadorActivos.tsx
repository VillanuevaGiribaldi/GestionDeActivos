import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Box, Button } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { buscarActivos } from '../../assets/services/busquedaService';
import type { ActivoAvanzado } from '../../types/activoAvanzado';
import ResultadosBusqueda from '../../components/ResultadosBusqueda.tsx';
import type { FiltrosActivosAvanzado } from '../../types/filtrosActivosAvanzado.tsx';
import Filtros from '@/components/Filtros.tsx';
import ModalActivo from '../../components/ModalActivo.tsx';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import ModalQrMasivo from '../../components/ModalQrMasivo.tsx';

export default function BuscadorActivos() {
    const location = useLocation();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const [activos, setActivos] = useState<ActivoAvanzado[]>([]);
    const [cargando, setCargando] = useState(true);
    const [modalNuevoAbierto, setModalNuevoAbierto] = useState(false);
    const [modalQrMasivoAbierto, setModalQrMasivoAbierto] = useState(false);
    const [recarga, setRecarga] = useState(0);

    const [filtros, setFiltros] = useState<FiltrosActivosAvanzado>(() => ({
        ...location.state?.filtros,
        ...(searchParams.get('idMarca') && { idMarca: Number(searchParams.get('idMarca')) }),
        ...(searchParams.get('idTipo') && { idTipo: Number(searchParams.get('idTipo')) }),
        ...(searchParams.get('idPersona') && { idPersona: Number(searchParams.get('idPersona')) }),
        ...(searchParams.get('idUbicacion') && { idUbicacion: Number(searchParams.get('idUbicacion')) }),
        ...(searchParams.get('idEstado') && { idEstado: Number(searchParams.get('idEstado')) }),
    }));

    useEffect(() => {
        let cancelado = false;

        const fetchActivos = async () => {
            setCargando(true);
            try {
                const respuesta = await buscarActivos({ ...filtros });
                if (!cancelado && respuesta.data) {
                    setActivos(respuesta.data);
                }
            } catch (error) {
                console.error('Error al buscar activos:', error);
            } finally {
                if (!cancelado) setCargando(false);
            }
        };

        const delaySearch = setTimeout(fetchActivos, 400);
        return () => {
            clearTimeout(delaySearch);
            cancelado = true;
        };
    }, [filtros, recarga]);

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <div className="max-w-7xl mx-auto space-y-6">
                <Box
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 2,
                        mb: 2,
                    }}
                >
                    <h1 style={{ margin: 0 }}>Búsqueda avanzada de activos</h1>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Button
                            variant="contained"
                            startIcon={<AddIcon />}
                            onClick={() => setModalNuevoAbierto(true)}
                        >
                            Nuevo Activo
                        </Button>
                        <Button
                            variant="outlined"
                            startIcon={<QrCode2Icon />}
                            disabled={cargando || activos.length === 0}
                            onClick={() => setModalQrMasivoAbierto(true)}
                        >
                            Imprimir QRs
                        </Button>
                    </Box>
                </Box>

                <Filtros filtro={filtros} setFiltros={setFiltros} />

                <ResultadosBusqueda results={activos} loading={cargando} />
            </div>

            <ModalActivo
                abierto={modalNuevoAbierto}
                onClose={() => setModalNuevoAbierto(false)}
                onGuardado={(idNuevo) => {
                    setModalNuevoAbierto(false);
                    if (idNuevo) {
                        navigate(`/activo/${idNuevo}`);
                    } else {
                        setRecarga((r) => r + 1);
                    }
                }}
            />
            <ModalQrMasivo
                abierto={modalQrMasivoAbierto}
                onClose={() => setModalQrMasivoAbierto(false)}
                activos={activos}
            />
        </div>
    );
}
