import { apiRequest } from "../../api/client";
import type { Activo } from "../../types/activo";
import type { apiResponse } from "../../types/apiResponse";

export const listarActivos = (filtros: JSON) => (
    apiRequest<Activo[]>("/activo",
        {
            method:"GET",
            body: JSON.stringify(filtros)
        }
    )
)
export const getActivo = (id: number) => 
    apiRequest<apiResponse<Activo>>(`/activo/${id}`)

export interface ActivoBasePayload {
    idMarca: number;
    idUbicacion: number;
    idTipo: number;
    idEstado: number;
    idFactura: number | null;
    idPersona: number | null;
    compone: number | null;
    nombre: string;
    precioUnitario: number | null;
    numeroSerie: string | null;
    modelo: string | null;
}

export interface NuevoActivoPayload extends ActivoBasePayload {
    valoresAtributos: Record<string, string>;
}

export const crearActivo = (datos: NuevoActivoPayload) => {
    return apiRequest<apiResponse<unknown> & { idActivo?: number }>(`/activo/nuevo`, {
        method: "POST",
        body: JSON.stringify({
            activo: datos,
        }),
    });
};

export const modificarActivo = (idActivo: number, datos: ActivoBasePayload) => {
    return apiRequest<apiResponse<unknown>>(`/activo/${idActivo}`, {
        method: "PUT",
        body: JSON.stringify({
            activo: {
                idActivo,
                ...datos,
            },
        }),
    });
};

export const modificarValorActivo = (
    idActivo: number,
    idAtributo: number,
    valor: string | null
) => {
    return apiRequest<apiResponse<unknown>>(`/activo/${idActivo}/valor`, {
        method: "PUT",
        body: JSON.stringify({
            valor: {
                idAtributo,
                valor,
            },
        }),
    });
};

export const bajaActivo = (
    idActivo: number,
    idEstadoBaja: number,
    comentario: string
) => {
    return apiRequest<apiResponse<unknown>>(`/activo/${idActivo}`, {
        method: "DELETE",
        body: JSON.stringify({
            idEstadoBaja,
            comentario,
        }),
    });
};

export const altaActivo = (
    idActivo: number,
    idEstadoAlta: number,
    comentario: string
) => {
    return apiRequest<apiResponse<unknown>>(`/activo/${idActivo}/alta`, {
        method: "PUT",
        body: JSON.stringify({
            idEstadoAlta,
            comentario,
        }),
    });
};








