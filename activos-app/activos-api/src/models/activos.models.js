import { pool } from "../config/mysql.js";

class Activo {
    static COLUMNAS_RESUMEN = ['tipoActivo', 'marca', 'modelo', 'ubicacion', 'estado'];
    constructor({ 
        idActivo, idMarca, idUbicacion, idTipo, idEstado, 
        idFactura, idPersona, compone, nombre, fechaRegistro, 
        valoresAtributos, precioUnitario, numeroSerie, modelo 
    }) {
        this.idActivo = idActivo ?? null;
        this.idMarca = idMarca;
        this.idUbicacion = idUbicacion;
        this.idTipo = idTipo;
        this.idEstado = idEstado;
        this.idFactura = idFactura ?? null;
        this.idPersona = idPersona ?? null;
        this.compone = compone ?? null;
        this.nombre = nombre;
        this.fechaRegistro = fechaRegistro ?? null;
        
        // El frontend envía un objeto llave/valor { "1": "16GB", "2": "Core i7" }.
        // Si viene como string, lo parseamos. Si ya es objeto, lo dejamos igual.
        this.valoresAtributos = (typeof valoresAtributos === 'string') 
            ? JSON.parse(valoresAtributos) 
            : (valoresAtributos || {});
            
        this.precioUnitario = precioUnitario;
        this.numeroSerie = numeroSerie;
        this.modelo = modelo;
    }

    static fromObject(data) {
        return new Activo(data);
    }

    async save(idUsuarioModificador) {
        // Ejecutamos el SP que inserta en Activos y distribuye el JSON en la tabla Valores
        const connection = await pool.getConnection();
        try {
            await connection.execute(
            `CALL sp_nuevoActivo( ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, @pIdActivo );`,
            [
                idUsuarioModificador, // Extraído del JWT
                this.idMarca,
                this.idUbicacion,
                this.idTipo,
                this.idEstado,
                this.idFactura,
                this.idPersona,
                this.compone,
                this.nombre,
                JSON.stringify(this.valoresAtributos), // Pasamos el JSON como String a MySQL
                this.precioUnitario,
                this.numeroSerie,
                this.modelo
            ]
        );
        const [rows] = await connection.query('SELECT @pIdActivo AS idActivo;');
        console.log(rows)
        return rows[0].idActivo;

        } finally {
            connection.release();
        }
    }

    async modificar(idUsuarioModificador) {
        const result = await pool.execute(
            `CALL sp_modificarActivo( ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? );`, 
            [
                this.idActivo,
                idUsuarioModificador, // Extraído del JWT
                this.idMarca,
                this.idUbicacion,
                this.idTipo,
                this.idEstado,
                this.idFactura,
                this.idPersona,
                this.compone,
                this.nombre,
//                JSON.stringify(this.valoresAtributos),
                this.precioUnitario,
                this.numeroSerie,
                this.modelo
            ]
        );
        return result;
    }
    static async modificarValor(idActivo, idUsuarioModificador, idAtributo, valor) {
        const result = await pool.execute(
            `CALL sp_setValor( ?, ?, ?, ?);`, 
            [
                idActivo,
                idUsuarioModificador, // Extraído del JWT
                idAtributo,
                valor               
            ]
        );
        return result;
    }

    static async darDeBaja(idActivo, idEstadoBaja, idUsuarioModificador, comentario) {
        const result = await pool.execute(
            'CALL sp_bajaActivo( ?, ?, ?, ? );', 
            [idActivo, idEstadoBaja, idUsuarioModificador, comentario]
        );
        return result;
    }

    static async darDeAlta(idActivo, idEstadoAlta, idUsuarioModificador, comentario) {
        const result = await pool.execute(
            'CALL sp_altaActivo( ?, ?, ?, ? );',
            [idActivo, idEstadoAlta, idUsuarioModificador, comentario]
        );
        return result;
    }

    static async buscarPorId(idActivo) {
        // sp_obtenerDetalleActivo empaqueta la tabla Valores de vuelta a un JSON
        const result = await pool.execute('CALL sp_buscarIdActivo( ? );', [idActivo]);
        return result[0][0][0]; 
    }
    static async obtenerValoresActivo(idActivo) {
        const result = await pool.execute('CALL sp_listarValoresActivo( ? );', [idActivo]);
        return result[0][0]
    }
    static async obtenerComponentesActivo(idActivo) {
        const result = await pool.execute('CALL sp_listarComponentesActivo( ? );', [idActivo]);
        return result[0][0]
    }

    static async listarAvanzado(filtros) {
        const { 
            filtroTexto, idTipo, idMarca, idUbicacion, idEstado, 
            idPersona, atributoClave, atributoValor, 
            ordenColumna, ordenDireccion, limit, offset 
        } = filtros;
        const result = await pool.execute(
            `CALL sp_buscarActivosAvanzado( ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? );`, 
            [
                filtroTexto || null,
                idTipo || null,
                idMarca || null,
                idUbicacion || null,
                idEstado || null,
                idPersona || null,
                atributoClave || null, // Clave de la tabla Valores
                atributoValor || null, // Valor en la tabla Valores
                ordenColumna || null,
                ordenDireccion || null,
                limit ? parseInt(limit) : 50,
                offset ? parseInt(offset) : 0
            ]
        );
        return result[0][0]; 
    }
    static async resumenActivos(agrupar = []) {
        // Solo dejamos pasar columnas de la whitelist y sin repetir
        let columnas = [...new Set(agrupar)].filter(c => Activo.COLUMNAS_RESUMEN.includes(c));

        // Sin agrupación indicada: comportamiento actual (todas las columnas)
        if (columnas.length === 0) columnas = Activo.COLUMNAS_RESUMEN;

        const lista = columnas.map(c => `\`${c}\``).join(', ');
        
        var sql = `
            SELECT ${lista},
                   CAST(SUM(cantidadTotal) AS UNSIGNED) AS cantidadTotal,
                   SUM(capitalInvertido) AS capitalInvertido
            FROM vw_resumenInventario
            GROUP BY ${lista}
            ORDER BY ${lista};
        `;
        if (columnas.length === 5) sql = `
            SELECT *
            FROM vw_resumenInventario;
        `;
        const [rows] = await pool.query(sql);
        return rows;
    }
}

export default Activo;
