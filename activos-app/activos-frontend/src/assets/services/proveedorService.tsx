import { apiRequest } from "../../api/client";
import type { DetalleItemProveedor, Proveedor } from "../../types/proveedor";
import type { apiResponse } from "../../types/apiResponse";

export const listarProveedores = (params?: Record<string, string | number>) => {
    const queryString = params
        ? '?' + new URLSearchParams(params as Record<string, string>).toString()
        : '';

    return apiRequest<apiResponse<Proveedor[]>>(`/proveedor${queryString}`, {
        method: "GET",
    });
};

export const getProveedor = (id: number) => {
    return apiRequest<apiResponse<Proveedor>>(`/proveedor/${id}`, {
        method: "GET"
    });
};
export const getDetalleProveedor = (id: number) => {
    return apiRequest<apiResponse<DetalleItemProveedor[]>>(`/proveedor/${id}/detalle`, {
        method: "GET"
    });
};

export interface ProveedorPayload {
    nombre: string;
    direccion: string | null;
    telefono: string | null;
    mail: string | null;
    descripcion: string | null;
}

export const crearProveedor = (datos: ProveedorPayload) => {
    return apiRequest<apiResponse<unknown>>(`/proveedor/nuevo`, {
        method: "POST",
        body: JSON.stringify({
            proveedor: datos,
        }),
    });
};

export const modificarProveedor = (idProveedor: number, datos: ProveedorPayload) => {
    return apiRequest<apiResponse<unknown>>(`/proveedor/${idProveedor}`, {
        method: "PUT",
        body: JSON.stringify({
            proveedor: {
                idProveedor,
                ...datos,
            },
        }),
    });
};

export const bajaProveedor = (idProveedor: number) => {
    return apiRequest<apiResponse<unknown>>(`/proveedor/${idProveedor}`, {
        method: "DELETE",
    });
};

export const altaProveedor = (idProveedor: number) => {
    return apiRequest<apiResponse<unknown>>(`/proveedor/${idProveedor}/alta`, {
        method: "PUT",
    });
};