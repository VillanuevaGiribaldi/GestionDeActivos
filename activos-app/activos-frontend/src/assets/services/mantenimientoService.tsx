import { apiRequest } from "../../api/client";
import type { Mantenimiento } from "../../types/mantenimiento";
import type { apiResponse } from "../../types/apiResponse";

export const listarMantenimientos = (params?: Record<string, string | number>) => {
    const queryString = params
        ? '?' + new URLSearchParams(params as Record<string, string>).toString()
        : '';

    return apiRequest<apiResponse<Mantenimiento[]>>(`/mantenimiento${queryString}`, {
        method: "GET",
    });
};

export const getMantenimiento = (id: number) => {
    return apiRequest<apiResponse<Mantenimiento>>(`/mantenimiento/${id}`, {
        method: "GET",
    });
};

export interface NuevoMantenimientoPayload {
    idActivo: number;
    idProveedor: number;
    fallaReportada: string;
    fechaEnvio: string;
    idEstadoEnReparacion: number;
}

export interface ModificarMantenimientoPayload {
    idProveedor: number;
    fallaReportada: string;
    fechaEnvio: string;
    reparacionRealizada: string | null;
    fechaDevolucion: string | null;
    costoTotal: number | null;
}

export interface FinalizarMantenimientoPayload {
    reparacionRealizada: string;
    fechaDevolucion: string;
    costoTotal: number | null;
    idEstadoPostReparacion: number;
}

export const crearMantenimiento = (datos: NuevoMantenimientoPayload) => {
    return apiRequest<apiResponse<{ idMantenimiento: number }>>(`/mantenimiento/nuevo`, {
        method: "POST",
        body: JSON.stringify({
            mantenimiento: datos,
        }),
    });
};

export const modificarMantenimiento = (
    idMantenimiento: number,
    datos: ModificarMantenimientoPayload
) => {
    return apiRequest<apiResponse<unknown>>(`/mantenimiento/${idMantenimiento}`, {
        method: "PUT",
        body: JSON.stringify({
            mantenimiento: {
                idMantenimiento,
                ...datos,
            },
        }),
    });
};

export const finalizarMantenimiento = (
    idMantenimiento: number,
    datos: FinalizarMantenimientoPayload
) => {
    return apiRequest<apiResponse<unknown>>(`/mantenimiento/${idMantenimiento}/finalizar`, {
        method: "PUT",
        body: JSON.stringify({
            mantenimiento: datos,
        }),
    });
};

export const bajaMantenimiento = (idMantenimiento: number) => {
    return apiRequest<apiResponse<unknown>>(`/mantenimiento/${idMantenimiento}`, {
        method: "DELETE",
    });
};

export const altaMantenimiento = (idMantenimiento: number) => {
    return apiRequest<apiResponse<unknown>>(`/mantenimiento/${idMantenimiento}/alta`, {
        method: "PUT",
    });
};