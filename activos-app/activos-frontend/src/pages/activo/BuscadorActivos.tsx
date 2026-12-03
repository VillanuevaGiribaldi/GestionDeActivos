import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { buscarActivos } from '../../assets/services/busquedaService';
import type { ActivoAvanzado } from '../../types/activoAvanzado';
import ResultadosBusqueda from '../../components/ResultadosBusqueda.tsx';
import type { FiltrosActivosAvanzado } from '../../types/filtrosActivosAvanzado.tsx';
import Filtros from '@/components/Filtros.tsx';
import ModalActivo from '../../components/ModalActivo.tsx';

export default function BuscadorActivos() {
    const location = useLocation();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const [activos, setActivos] = useState<ActivoAvanzado[]>([]);
    const [cargando, setCargando] = useState(true);
    const [modalNuevoAbierto, setModalNuevoAbierto] = useState(false);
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
                <div className="flex items-center justify-between">
                    <h1 className="text-3xl font-bold text-gray-800">Búsqueda avanzada de activos</h1>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => setModalNuevoAbierto(true)}
                    >
                        Nuevo Activo
                    </Button>
                </div>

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
        </div>
    );
}
