import { apiRequest } from "../../api/client";
import type { Ubicacion } from "../../types/ubicacion";
import type { apiResponse } from "../../types/apiResponse";

export const listarUbicaciones = (params?: Record<string, string | number>) => {
    const queryString = params
        ? '?' + new URLSearchParams(params as Record<string, string>).toString()
        : '';

    return apiRequest<apiResponse<Ubicacion[]>>(`/ubicacion${queryString}`, {
        method: "GET",
    });
};

export const getUbicacion = (idUbicacion: number) => {
    return apiRequest<apiResponse<Ubicacion>>(`/ubicacion/${idUbicacion}`, {
        method: "GET",
    });
};

export interface UbicacionPayload {
    idUbicacionPadre: number | null;
    nombre: string;
    descripcion: string | null;
    estado?: string;
}

export const crearUbicacion = (datos: UbicacionPayload) => {
    return apiRequest<apiResponse<{ idUbicacion: number }>>(`/ubicacion/nueva`, {
        method: "POST",
        body: JSON.stringify({
            ubicacion: {
                ...datos,
                estado: datos.estado || "A",
            },
        }),
    });
};

export const modificarUbicacion = (idUbicacion: number, datos: UbicacionPayload) => {
    return apiRequest<apiResponse<unknown>>(`/ubicacion/${idUbicacion}`, {
        method: "PUT",
        body: JSON.stringify({
            ubicacion: {
                idUbicacion,
                idUbicacionPadre: datos.idUbicacionPadre,
                nombre: datos.nombre,
                descripcion: datos.descripcion,
            },
        }),
    });
};

export const bajaUbicacion = (idUbicacion: number) => {
    return apiRequest<apiResponse<unknown>>(`/ubicacion/${idUbicacion}`, {
        method: "DELETE",
    });
};

export const altaUbicacion = (idUbicacion: number) => {
    return apiRequest<apiResponse<unknown>>(`/ubicacion/${idUbicacion}/alta`, {
        method: "PUT",
    });
};