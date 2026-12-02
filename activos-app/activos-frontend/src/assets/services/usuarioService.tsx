import { apiRequest } from "../../api/client";
import type { Usuario } from "../../types/usuario";
import type { apiResponse } from "../../types/apiResponse";

export const listarUsuarios = (params?: Record<string, string | number>) => {
    const queryString = params 
        ? '?' + new URLSearchParams(params as Record<string, string>).toString() 
        : '';
        
    return apiRequest<apiResponse<Usuario[]>>(`/usuario${queryString}`, {
        method: "GET"
    });
};
export const getUsuario = (id: number) => {
    if(!id) throw new Error("Id invalido");
           
    return apiRequest<apiResponse<Usuario>>(`/usuario/${id}`, {
        method: "GET"
    });
}
export const getUsuarioPersona = (id: number) => {
    if(!id) throw new Error("Id invalido");
           
    return apiRequest<apiResponse<Usuario>>(`/persona/${id}/usuario`, {
        method: "GET"
    });
}

export interface NuevoUsuarioPayload {
    idPersona: number;
    username: string;
    password: string;
    rol: string;
    estado?: string;
}

export interface ModificarUsuarioPayload {
    idPersona: number;
    username: string;
    password?: string;
    rol: string;
}

export const crearUsuario = (datos: NuevoUsuarioPayload) => {
    return apiRequest<apiResponse<unknown>>(`/usuario/nuevo`, {
        method: "POST",
        body: JSON.stringify({
            usuario: {
                ...datos,
                estado: datos.estado || "A",
            },
        }),
    });
};

export const modificarUsuario = (idUsuario: number, datos: ModificarUsuarioPayload) => {
    const payloadUsuario: Record<string, unknown> = {
        idUsuario,
        idPersona: datos.idPersona,
        username: datos.username,
        rol: datos.rol,
    };

    // Solo enviamos password si el administrador escribió una nueva
    if (datos.password && datos.password.trim() !== "") {
        payloadUsuario.password = datos.password;
    }

    return apiRequest<apiResponse<unknown>>(`/usuario/${idUsuario}`, {
        method: "PUT",
        body: JSON.stringify({
            usuario: payloadUsuario,
        }),
    });
};

export const bajaUsuario = (idUsuario: number) => {
    return apiRequest<apiResponse<unknown>>(`/usuario/${idUsuario}`, {
        method: "DELETE",
    });
};

export const altaUsuario = (idUsuario: number) => {
    return apiRequest<apiResponse<unknown>>(`/usuario/${idUsuario}/alta`, {
        method: "PUT",
    });
};