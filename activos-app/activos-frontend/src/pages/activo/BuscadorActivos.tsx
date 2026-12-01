import { useEffect, useState } from 'react';
//import { useNavigate } from 'react-router-dom';
import { useLocation, useSearchParams } from 'react-router-dom';
import { buscarActivos } from '../../assets/services/busquedaService';
import type { ActivoAvanzado } from '../../types/activoAvanzado';

// Necesitas instalar iconos si no lo has hecho: npm install @mui/icons-material
import ResultadosBusqueda from '../../components/ResultadosBusqueda.tsx';
import type { FiltrosActivosAvanzado } from '../../types/filtrosActivosAvanzado.tsx';
import Filtros from '@/components/Filtros.tsx';

export default function BuscadorActivos() {
    const location = useLocation();

    
    const [activos, setActivos] = useState<ActivoAvanzado[]>([]);
    const [cargando, setCargando] = useState(true);
    //const [textoBusqueda, setTextoBusqueda] = useState('');
    
    const [searchParams] = useSearchParams();
    // const [filtros, setFiltros] = useState<FiltrosActivosAvanzado>(() => ({
    //   filtroTexto: "",
    //   ...filtrosRecibidos  
    // }))
    console.log("buscador av:"+JSON.stringify(location.state?.filtros))
    const [filtros, setFiltros] = useState<FiltrosActivosAvanzado>(() => ({
        ...location.state?.filtros,
        ...(searchParams.get('idMarca') && {
            idMarca: Number(searchParams.get('idMarca'))
        }),
        ...(searchParams.get('idTipo') && {
            idTipo: Number(searchParams.get('idTipo'))
        }),
        ...(searchParams.get('idPersona') && {
            idPersona: Number(searchParams.get('idPersona'))
        })
    }));

    //const navigate = useNavigate();
    // Keep filters in sync if the URL changes while the page is already mounted
    // useEffect(() => {
    //     const idMarca = searchParams.get('idMarca');
    //     const idTipo = searchParams.get('idTipo');
    //     setFiltros(prev => ({
    //         ...prev,
    //         idMarca: idMarca ? parseInt(idMarca) : undefined,
    //         idTipo: idTipo ? parseInt(idTipo) : undefined,
    //     }));
    // }, [searchParams]);
    // Efecto para buscar. Se dispara al montar o cuando el usuario tipea
    useEffect(() => {
        let cancelado = false;
        
        const fetchActivos = async () => {
            setCargando(true);
            try {
                const respuesta = await buscarActivos({
                    ...filtros,
                });
                if (!cancelado && respuesta.data) {
                    setActivos(respuesta.data);
                }
            } catch (error) {
                console.error('Error al buscar activos:', error);
            } finally {
                if (!cancelado) setCargando(false);
            }
        };
        
        // Un simple "debounce" para no saturar la BD en cada pulsación de tecla
        const delaySearch = setTimeout(fetchActivos, 400);
        return () => {
            clearTimeout(delaySearch)
            cancelado=true
        };
        
    }, [ filtros]);

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <div className="max-w-7xl mx-auto space-y-6">
                <h1 className="text-3xl font-bold text-gray-800">Busqueda avanzada de activos</h1>
                               

                {/* Filtros */}
                <Filtros
                    filtro={filtros}
                    setFiltros={setFiltros}
                />
                {/* Grilla de Resultados */}
                <ResultadosBusqueda 
                    results={activos}
                    loading={cargando}
                    
                />
            </div>
        </div>
    );
}