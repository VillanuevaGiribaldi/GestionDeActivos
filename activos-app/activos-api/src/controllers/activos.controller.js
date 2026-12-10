import Activo from '../models/activos.models.js';
import catchSQL45000 from '../utils/error.handler.js';

const COLUMNAS_ORDEN_VALIDAS = [
    'nombreActivo',
    'numeroSerie',
    'marca',
    'tipo',
    'estado',
    'ubicacion',
    'fechaRegistro'
];
const DIRECCIONES_ORDEN_VALIDAS = ['ASC', 'DESC'];

const nuevoActivo = async (req, res) => {
    try {
        const idUsuario = req.usuario.id; // Del middleware authDefault
        
        const activo = Activo.fromObject(req.body.activo);
        const idGenerado = await activo.save(idUsuario);
        
        // MySQL devuelve el row modificado o el OUT dependiendo de tu implementación del SP

        return res.status(201).json({
            message: 'Activo registrado exitosamente',
            idActivo: idGenerado
        });
    } catch (error) {
        console.error('Error al registrar el activo:', error);
        if (!catchSQL45000(res, error, "No se pudo registrar el activo")) {
            return res.status(500).json({ message: 'Error interno al crear el activo' });
        }
    }
}

const getActivo = async (req, res) => {
    try {
        const activoData = await Activo.buscarPorId(parseInt(req.params.id));
        if (!activoData) {
            return res.status(404).json({ message: "No existe el activo indicado" });
        }
        const valoresData = await Activo.obtenerValoresActivo(parseInt(req.params.id))
        activoData.valores = valoresData
        const componentesData = await Activo.obtenerComponentesActivo(parseInt(req.params.id))
        activoData.componentes = componentesData
        console.log(activoData)
    if (activoData.compone){
        const padreData = await Activo.buscarPorId(parseInt(activoData.compone))
        activoData.padre = padreData
    } else  {activoData.padre = null}
        res.status(200).json({
            data: activoData,
            message: "Operación exitosa"
        });
    } catch (error) {
        console.error('Error al buscar el activo:', error);
        catchSQL45000(res, error, "No se pudo encontrar el activo");
        if (!res.headersSent) res.status(500).json({ message: "Error interno al buscar el activo" });
    }
}

const listarActivos = async (req, res) => {
    try {

        if (req.body.filtros?.ordenColumna && !COLUMNAS_ORDEN_VALIDAS.includes(req.body.filtros?.ordenColumna)) {
            return res.status(400).json({
                message: `Columna no válida. Valores permitidos: ${COLUMNAS_ORDEN_VALIDAS.join(', ')}`
            });
        }

        if (req.body.filtros?.ordenDireccion && !DIRECCIONES_ORDEN_VALIDAS.includes(String(req.body.filtros?.ordenDireccion).toUpperCase())) {
            return res.status(400).json({
                message: "orden no válido. Valores permitidos: ASC, DESC"
            });
        }
        const result = await Activo.listarAvanzado(req.body.filtros);
        
        res.status(200).json({ 
            message: "Operación exitosa",
            data: result
        });
    } catch (error) {
        console.error('Error al listar los activos:', error);
        catchSQL45000(res, error, "No se pudo listar los activos");
        if (!res.headersSent) res.status(500).json({ message: "Error interno al listar los activos" });
    }
}

const modificarActivo = async (req, res) => {
    try {
        const idUrl = parseInt(req.params.id);
        const idUsuario = req.usuario.id;
        
        if (idUrl !== parseInt(req.body.activo.idActivo)) {
            return res.status(400).json({ message: "Los IDs de la URL y del cuerpo no se corresponden" });
        }
        
        const activo = Activo.fromObject(req.body.activo);
        await activo.modificar(idUsuario);
        
        return res.status(200).json({ message: "Activo modificado exitosamente" });

    } catch (error) {
        console.error('Error al modificar el activo:', error);
        if (!catchSQL45000(res, error, "No se pudo modificar el activo")) {
            return res.status(500).json({ message: "Error interno al modificar el activo" });
        }
    }
}

const modificarValorActivo = async (req, res) => {
    try {
        const idUrl = parseInt(req.params.id);
        const idUsuario = req.usuario.id;
        
        
        if (!req.body.valor.idAtributo){
            return res.status(400).json({ message: "Indique el atributo que desea modificar" });
        }
        console.log(idUsuario )

        await Activo.modificarValor(idUrl, idUsuario ,req.body.valor?.idAtributo, req.body.valor?.valor ?? null )

        return res.status(200).json({ message: "Activo modificado exitosamente" });

    } catch (error) {
        console.error('Error al modificar el activo:', error);
        if (!catchSQL45000(res, error, "No se pudo modificar el activo")) {
            return res.status(500).json({ message: "Error interno al modificar el activo" });
        }
    }
}
const bajaActivo = async (req, res) => {
    try {
        const idUrl = parseInt(req.params.id);
        const idUsuario = parseInt(req.usuario.id);
        
        const comentario = req.body?.comentario || 'Baja lógica del sistema';
        
        if (!req.body?.idEstadoBaja) {
            return res.status(400).json({ message: "Debe indicar un estado de baja (idEstadoBaja) en el cuerpo de la petición" });
        }
        const idEstadoBaja = parseInt(req.body.idEstadoBaja);

        await Activo.darDeBaja(idUrl, idEstadoBaja, idUsuario, comentario);
        return res.status(200).json({ message: "Activo dado de baja exitosamente" });
    } catch (error) {
        console.error('Error al dar de baja el activo:', error);
        if (!catchSQL45000(res, error, "No se pudo dar de baja el activo")) {
            return res.status(500).json({ message: "Error interno al dar de baja el activo" });
        }
    }
}

const altaActivo = async (req, res) => {
    try {
        const idUrl = parseInt(req.params.id);
        const idUsuario = parseInt(req.usuario.id);

        const comentario = req.body?.comentario || 'Alta / Reactivación del activo';

        if (!req.body?.idEstadoAlta) {
            return res.status(400).json({
                message: "Debe indicar un estado de alta (idEstadoAlta) en el cuerpo de la petición"
            });
        }
        const idEstadoAlta = parseInt(req.body.idEstadoAlta);

        await Activo.darDeAlta(idUrl, idEstadoAlta, idUsuario, comentario);
        return res.status(200).json({ message: "Activo dado de alta exitosamente" });
    } catch (error) {
        console.error('Error al dar de alta el activo:', error);
        if (!catchSQL45000(res, error, "No se pudo dar de alta el activo")) {
            return res.status(500).json({ message: "Error interno al dar de alta el activo" });
        }
    }
};

const resumenActivos =async (req,res) => {

    try {

        const agrupar = req.query.agrupar
            ? String(req.query.agrupar).split(',').map(c => c.trim())
            : [];

        const invalidas = agrupar.filter(c => !Activo.COLUMNAS_RESUMEN.includes(c));
        if (invalidas.length > 0) {
            return res.status(400).json({
                message: `Columnas de agrupación no válidas: ${invalidas.join(', ')}`,
                error: `Permitidas: ${Activo.COLUMNAS_RESUMEN.join(', ')}`
            });
        }

        const result = await Activo.resumenActivos(agrupar)
        res.status(200).json({ 
            message: "Operación exitosa",
            data: result
        });
    } catch (error) {
        catchSQL45000(res, error, "No se pudo obtener el resumen de activos")
        console.log(error)
        if (!res.headersSent) res.status(500).json({ message: "Error interno al obtener el resumen de activos" });
    }
}

export { nuevoActivo, getActivo, listarActivos,resumenActivos, modificarActivo,modificarValorActivo, bajaActivo, altaActivo };
