import { apiRequest } from "../../api/client";
import type { Imagen } from "../../types/imagen";
import type { apiResponse } from "../../types/apiResponse";
import { getToken } from "../../auth/auth";

export const listarImagenes = (params?: Record<string, string | number>) => {
    const queryString = params 
        ? '?' + new URLSearchParams(params as Record<string, string>).toString() 
        : '';
        
    return apiRequest<apiResponse<Imagen[]>>(`/imagen${queryString}`, {
        method: "GET"
    });
};

export const subirImagen = async (idActivo: number, archivo: File, descripcion?: string) => {
    const form = new FormData();
    form.append("idActivo", String(idActivo));
    if (descripcion) form.append("descripcion", descripcion);
    form.append("imagen", archivo); // el nombre debe ser "imagen"

    const respuesta = await fetch("/api/imagen/nueva", {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` }, // SIN Content-Type
        body: form,
    });
    const data = await respuesta.json();
    if (!respuesta.ok) throw new Error(data.error || data.message || "No se pudo subir la imagen");
    return data as { message: string; idImagen: number; ruta: string };
};
export const eliminarImagen = async (idImagen:number) => {
    return apiRequest<apiResponse<unknown>>(`/Imagen/${idImagen}`, {
        method: "DELETE",
    });
}