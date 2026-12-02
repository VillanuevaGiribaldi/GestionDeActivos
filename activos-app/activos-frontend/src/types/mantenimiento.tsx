export interface Mantenimiento {
    idMantenimiento: number;
    fallaReportada: string | null;
    fechaEnvio: string;
    reparacionRealizada: string | null;
    fechaDevolucion: string | null;
    costoTotal: number | null;
    estado?: string;
    idActivo: number;
    nombreActivo?: string;
    numeroSerie?: string | null;
    idProveedor: number;
    nombreProveedor?: string;
}