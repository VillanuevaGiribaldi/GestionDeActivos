import type { ActivosResumen } from "@/types/activosResumen";
import type { FiltrosActivosAvanzado } from "@/types/filtrosActivosAvanzado";
import {
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper
} from "@mui/material";
import { useNavigate } from "react-router-dom";


interface DataTableProps {
    data: ActivosResumen[];
    onChange: (item: ActivosResumen[])=> void;
}


// idActivo: "ID",
// nombre: "Nombre",
// marca: "Marca",
// modelo: "Modelo",
// tipoActivo: "Tipo de activo",
// precio: "Precio",
// estado: "Estado" 




export default function Resumen ({data, onChange} : DataTableProps){
    if (!data || data.length === 0) {
        return <p>Datos no disponibles</p>;
    }
    
    const columns = Object.keys(data[0]);
    
    const navigate = useNavigate();

    const handleClickFila= (fila: ActivosResumen) =>{
    
        
        const filtros: FiltrosActivosAvanzado = {
            idMarca: fila.idMarca,
            idTipo: fila.idTipo,
            idUbicacion: fila.idUbicacion,
            filtroTexto: fila.modelo
        };

        navigate("/activos", {
            state: { filtros }
        });
    }

    return (
        <>
        <TableContainer component={Paper}>
            <Table stickyHeader size="small">
                {/* Header */}
                <TableHead>
                    <TableRow>
                        <TableCell><strong>Tipo de activo</strong></TableCell>
                        <TableCell><strong>Marca</strong></TableCell>
                        <TableCell><strong>Modelo</strong></TableCell>
                        <TableCell><strong>Ubicación</strong></TableCell>
                        <TableCell><strong>Estado</strong></TableCell>
                        <TableCell align="right"><strong>Cantidad</strong></TableCell>
                        <TableCell align="right"><strong>Capital invertido</strong></TableCell>
                    </TableRow>
                </TableHead>

                {/* Rows */}
                <TableBody>
                    {data.map((row, index) => (
                        <TableRow
                            key={`row-${index}`}
                            hover
                            onClick={() => handleClickFila(row)}
                            sx={{ cursor: "pointer" }}
                        >
                            <TableCell>{row.tipoActivo ?? "-"}</TableCell>
                            <TableCell>{row.marca ?? "-"}</TableCell>
                            <TableCell>{row.modelo ?? "-"}</TableCell>
                            <TableCell>{row.ubicacion ?? "-"}</TableCell>
                            <TableCell>{row.estado ?? "-"}</TableCell>
                            <TableCell align="right">{row.cantidadTotal ?? "-"}</TableCell>
                            <TableCell align="right">
                                {row.capitalInvertido != null
                                    ? Number(row.capitalInvertido).toLocaleString("es-AR", {
                                          style: "currency",
                                          currency: "ARS",
                                      })
                                    : "-"}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </TableContainer>
        </>
    );

}

