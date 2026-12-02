export interface Factura {
    idFactura: number;
    fecha: string;
    monto: number;
    moneda: string;
    numero: string | null;
    ruta: string | null;
    estado: string;
    idProveedor: number | null;
    nombreProveedor: string | null;
}