import { apiRequest } from "../../api/client";
import type { Factura } from "../../types/factura";
import type { apiResponse } from "../../types/apiResponse";

export const listarFacturas = (params?: Record<string, string | number>) => {
    const queryString = params
        ? '?' + new URLSearchParams(params as Record<string, string>).toString()
        : '';

    return apiRequest<apiResponse<Factura[]>>(`/factura${queryString}`, {
        method: "GET",
    });
};

export const getFactura = (id: number) => {
    return apiRequest<apiResponse<Factura>>(`/factura/${id}`, {
        method: "GET",
    });
};

export interface FacturaPayload {
    idProveedor: number | null;
    fecha: string;
    monto: number;
    moneda: string;
    numero: string | null;
    ruta: string | null;
    estado?: string;
}

export const crearFactura = (datos: FacturaPayload) => {
    return apiRequest<apiResponse<unknown>>(`/factura/nueva`, {
        method: "POST",
        body: JSON.stringify({
            factura: {
                ...datos,
                estado: datos.estado || "A",
            },
        }),
    });
};

export const modificarFactura = (idFactura: number, datos: FacturaPayload) => {
    return apiRequest<apiResponse<unknown>>(`/factura/${idFactura}`, {
        method: "PUT",
        body: JSON.stringify({
            factura: {
                idFactura,
                idProveedor: datos.idProveedor,
                fecha: datos.fecha,
                monto: datos.monto,
                moneda: datos.moneda,
                numero: datos.numero,
                ruta: datos.ruta,
            },
        }),
    });
};

export const bajaFactura = (idFactura: number) => {
    return apiRequest<apiResponse<unknown>>(`/factura/${idFactura}`, {
        method: "DELETE",
    });
};

export const altaFactura = (idFactura: number) => {
    return apiRequest<apiResponse<unknown>>(`/factura/${idFactura}/alta`, {
        method: "PUT",
    });
};