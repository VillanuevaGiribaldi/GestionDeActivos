export interface Ubicacion {
    idUbicacion: number;
    ruta: string;
    nombre: string;
    descripcion: string | null;
    estado: string;
    idUbicacionPadre: number | null;
    nombreUbicacionPadre: string | null;
}