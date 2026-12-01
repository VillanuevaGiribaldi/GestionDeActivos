export interface Ubicacion {
    idUbicacion: number;
    nombre: string;
    descripcion: string | null;
    estado: string;
    idUbicacionPadre: number | null;
    nombreUbicacionPadre: string | null;
}