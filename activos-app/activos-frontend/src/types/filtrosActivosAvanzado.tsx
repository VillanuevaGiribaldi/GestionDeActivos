export interface FiltrosActivosAvanzado {
    filtroTexto?: string | ""
    idTipo?: number;
    idMarca?: number;
    idUbicacion?: number;
    idEstado?: number;
    idPersona?: number;

    atributoClave?: string;
    atributoValor?: string;

    ordenColumna?: typeof ORDENES_COLUMNAS_PERMITIDOS[number];
    ordenDireccion?: 'ASC' | 'DESC';

    limit?: number;
    offset?: number;
}
export const ORDENES_COLUMNAS_PERMITIDOS= [null,'nombreActivo', 'numeroSerie', 'marca'
   , 'tipo', 'estado', 'ubicacion', 'fechaRegistro'] 