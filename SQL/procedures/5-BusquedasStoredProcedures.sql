-- ===========================================  BUSCAR ATRIBUTOS AVANZADO
DROP PROCEDURE IF EXISTS sp_buscarActivosAvanzado;
DELIMITER //

CREATE PROCEDURE sp_buscarActivosAvanzado(
    -- 1. Búsqueda global de texto (Nombre, Modelo, Serie y Catálogos)
    IN pFiltroTexto VARCHAR(100), 
    
    -- 2. Filtros exactos por catálogos (Opcionales, envían IDs)
    IN pIdTipo INT,
    IN pIdMarca INT,
    IN pIdUbicacion INT,
    IN pIdEstado INT,
    IN pIdPersona INT,
    
    -- 3. Filtros avanzados para atributos dinámicos (JSON)
    IN pAtributoClave VARCHAR(45),
    IN pAtributoValor VARCHAR(100),
    
    -- 4. Ordenamiento Dinámico
    IN pOrdenColumna VARCHAR(45),
    IN pOrdenDireccion VARCHAR(4), -- 'ASC' o 'DESC'
    
    -- 5. Paginación
    IN pLimit INT,
    IN pOffset INT
)
BEGIN

    
    -- =========================================================================
    -- 1. SANITIZACIÓN CRÍTICA (Frontend a BD)
    -- =========================================================================
    -- Convertimos strings vacíos enviados por la web a NULL reales
    IF TRIM(pFiltroTexto) = '' THEN SET pFiltroTexto = NULL; END IF;
    IF TRIM(pAtributoClave) = '' THEN SET pAtributoClave = NULL; END IF;
    IF TRIM(pAtributoValor) = '' THEN SET pAtributoValor = NULL; END IF;
    IF TRIM(pOrdenColumna) = '' OR pOrdenColumna IS NULL THEN SET pOrdenColumna = NULL; END IF;
    IF TRIM(pOrdenDireccion) = '' THEN SET pOrdenDireccion = NULL; END IF;

    -- =========================================================================
    -- 2. CONFIGURACIÓN DE SEGURIDAD Y VALORES POR DEFECTO
    -- =========================================================================
    IF pLimit IS NULL OR pLimit <= 0 THEN SET pLimit = 50; END IF;
    IF pOffset IS NULL OR pOffset < 0 THEN SET pOffset = 0; END IF;
    IF pOrdenColumna IS NULL THEN SET pOrdenColumna = 'fechaRegistro'; END IF;
    IF pOrdenDireccion IS NULL THEN SET pOrdenDireccion = 'DESC'; END IF;

    -- =========================================================================
    -- 3. CONSULTA PRINCIPAL
    -- =========================================================================
    SELECT 
        a.idActivo,
        a.nombre AS nombreActivo,
        a.numeroSerie,
        a.modelo,
        a.precioUnitario,
        a.fechaRegistro,
        
        
        -- Nombres legibles de los catálogos para el frontend
        t.nombre AS tipo,
        m.nombre AS marca,
        u.nombre AS nombreUbicacion,
        u.ruta AS ubicacion,
        e.nombre AS estado,
        CONCAT(p.nombre, ' ', p.apellido) AS personaAsignada,
        
        -- JSON completo de características extra
--        a.atributosExtra,
        
        -- Función de Ventana para el Total de Registros (Paginación Frontend)
        COUNT(*) OVER() AS totalRegistrosTotales
        
    FROM Activos a
    -- INNER JOIN para los catálogos obligatorios 
    INNER JOIN Tipos t ON a.idTipo = t.idTipo
    INNER JOIN Marcas m ON a.idMarca = m.idMarca
    INNER JOIN Ubicaciones u ON a.idUbicacion = u.idUbicacion 
    INNER JOIN Estados e ON a.idEstado = e.idEstado
    -- LEFT JOIN para el catálogo opcional
    LEFT JOIN Personas p ON a.idPersona = p.idPersona
    
    WHERE 
        -- A) BÚSQUEDA GLOBAL HÍBRIDA (Busca texto en Activos Y Catálogos)
        (pFiltroTexto IS NULL OR 
         a.nombre LIKE CONCAT('%', pFiltroTexto, '%') OR 
         a.numeroSerie LIKE CONCAT('%', pFiltroTexto, '%') OR 
         a.modelo LIKE CONCAT('%', pFiltroTexto, '%') OR
         t.nombre LIKE CONCAT('%', pFiltroTexto, '%') OR 
         m.nombre LIKE CONCAT('%', pFiltroTexto, '%') OR 
         u.nombre LIKE CONCAT('%', pFiltroTexto, '%') OR 
         e.nombre LIKE CONCAT('%', pFiltroTexto, '%')
        )
        
        -- B) FILTROS EXACTOS POR ID (Dropdowns)
        AND (pIdTipo IS NULL OR a.idTipo = pIdTipo)
        AND (pIdMarca IS NULL OR a.idMarca = pIdMarca)
        AND (pIdUbicacion IS NULL OR (
            EXISTS(
                     
                            WITH RECURSIVE Descendientes AS 
                            (
                                SELECT idUbicacion, nombre 
                                FROM `Ubicaciones`
                                WHERE `idUbicacion`=pIdUbicacion

                                UNION 

                                SELECT u.`idUbicacion`,u.nombre
                                FROM `Ubicaciones` u INNER JOIN Descendientes d
                                ON u.`idUbicacionPadre` = d.`idUbicacion`
                            ) 
                        SELECT 1 FROM Descendientes
                        WHERE a.`idUbicacion`= Descendientes.`idUbicacion`
            )
        ))
        AND (pIdEstado IS NULL OR a.idEstado = pIdEstado)
        AND (pIdPersona IS NULL OR a.idPersona = pIdPersona)
        -- C) FILTRO PROFUNDO EN JSON (Case-insensitive)
        AND (pAtributoClave IS NULL OR pAtributoValor IS NULL 
            OR EXISTS (
                SELECT 1 FROM Valores v
                INNER JOIN `Atributos` atr ON v.`idAtributo`=atr.`idAtributo`
                WHERE atr.nombre LIKE CONCAT('%',pAtributoClave,'%') AND v.`idActivo`=a.`idActivo` AND v.valor LIKE CONCAT('%',pAtributoValor,'%')
                )
            ) 
        
    -- =========================================================================
    -- 4. ORDENAMIENTO DINÁMICO SEGURO (Anti-Inyección SQL)
    -- =========================================================================
    ORDER BY 
        CASE WHEN pOrdenDireccion = 'ASC' THEN
            CASE pOrdenColumna
                WHEN 'nombreActivo' THEN a.nombre
                WHEN 'numeroSerie' THEN a.numeroSerie
                WHEN 'marca' THEN m.nombre
                WHEN 'tipo' THEN t.nombre
                WHEN 'estado' THEN e.nombre
                WHEN 'ubicacion' THEN u.nombre
                ELSE a.fechaRegistro
            END
        END ASC,
        CASE WHEN pOrdenDireccion = 'DESC' THEN
            CASE pOrdenColumna
                WHEN 'nombreActivo' THEN a.nombre
                WHEN 'numeroSerie' THEN a.numeroSerie
                WHEN 'marca' THEN m.nombre
                WHEN 'tipo' THEN t.nombre
                WHEN 'estado' THEN e.nombre
                WHEN 'ubicacion' THEN u.nombre
                ELSE a.fechaRegistro
            END
        END DESC
        
    -- =========================================================================
    -- 5. PAGINACIÓN
    -- =========================================================================
    LIMIT pLimit OFFSET pOffset;

END//
DELIMITER ;

-- ===========================================  VER HISTORIAL ACTIVO
DROP PROCEDURE IF EXISTS sp_verHistorialActivo;
DELIMITER //

CREATE PROCEDURE sp_verHistorialActivo(
    IN pIdActivo INT
)
BEGIN
    -- 1. Validación temprana
    IF pIdActivo IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Debe indicar el ID del activo para consultar su historial';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM Activos WHERE idActivo = pIdActivo) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El activo indicado no existe en el sistema';
    END IF;

    -- 2. Consulta de lectura (Timeline)
    SELECT 
        h.idHistorial,
        h.fecha,
        u.username AS usuario,
        CONCAT(p.nombre, ' ', p.apellido) AS responsable,
        
        -- Traducción de los códigos de auditoría para el Frontend
        CASE h.tipo
            WHEN 'A' THEN 'Alta de Activo'
            WHEN 'M' THEN 'Modificación'
            WHEN 'B' THEN 'Baja'
            WHEN 'R' THEN 'Envío a Reparación'
            WHEN 'D' THEN 'Devolución de Reparación'
            ELSE 'Otro'
        END AS accionRealizada,
        
        h.comentario,
        
        -- Los JSON se devuelven crudos para que el Frontend dibuje un "Antes vs Después"
        h.estadoAnterior,
        h.estadoNuevo
        
    FROM Historial h
    INNER JOIN Usuarios u ON h.idUsuario = u.idUsuario
    INNER JOIN Personas p ON u.idPersona = p.idPersona
    WHERE h.idActivo = pIdActivo
    ORDER BY h.fecha DESC;

END//
DELIMITER ;

-- ===========================================  VER HISTORIAL POR FECHAS
DROP PROCEDURE IF EXISTS sp_verHistorialFechas;
DELIMITER //

CREATE PROCEDURE sp_verHistorialFechas(
    IN pFechaInicio DATETIME,
    IN pFechaFin DATETIME
)
BEGIN
    -- 1. Validación de coherencia temporal
    IF pFechaInicio IS NOT NULL AND pFechaFin IS NOT NULL AND pFechaInicio > pFechaFin THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La fecha de inicio no puede ser mayor a la fecha de fin';
    END IF;

    -- 2. Consulta del reporte global 
    SELECT 
        h.idHistorial,
        h.fecha,
        
        -- Datos del Activo 
        a.idActivo,
        a.nombre AS nombreActivo,
        a.numeroSerie,
        
        -- Datos del responsable del cambio
        u.username AS usuario,
        CONCAT(p.nombre, ' ', p.apellido) AS responsable,
        
        -- Traducción de códigos 
        CASE h.tipo
            WHEN 'A' THEN 'Alta de Activo'
            WHEN 'M' THEN 'Modificación'
            WHEN 'B' THEN 'Baja'
            WHEN 'R' THEN 'Envío a Reparación'
            WHEN 'D' THEN 'Devolución de Reparación'
            ELSE 'Otro'
        END AS accionRealizada,
        
        h.comentario,
        h.estadoAnterior,
        h.estadoNuevo
        
    FROM Historial h
    INNER JOIN Activos a ON h.idActivo = a.idActivo
    INNER JOIN Usuarios u ON h.idUsuario = u.idUsuario
    INNER JOIN Personas p ON u.idPersona = p.idPersona
    
    WHERE 
        -- Filtros dinámicos por rango de fechas
        (pFechaInicio IS NULL OR h.fecha >= pFechaInicio) AND
        (pFechaFin IS NULL OR h.fecha <= pFechaFin)
        
    ORDER BY h.fecha DESC;

END//
DELIMITER ;

DROP PROCEDURE IF EXISTS sp_buscarIdActivo;
DELIMITER //

CREATE PROCEDURE sp_buscarIdActivo(
    IN pId INT
)
BEGIN
    SELECT
        a.idActivo,
        a.nombre AS `nombre del activo`,
        a.numeroSerie,
        a.compone,
        a.modelo,
        a.precioUnitario,
        a.fechaRegistro,
        
        
        -- Nombres legibles de los catálogos para el frontend
        t.nombre AS tipo,
        a.idTipo,
        m.nombre AS marca,
        a.idMarca,
        u.ruta AS ubicacion,
        u.nombre AS `Nombre ubicacion`,
        a.idUbicacion,
        e.nombre AS estado,
        a.idEstado,
        CONCAT(p.nombre, ' ', p.apellido) AS personaAsignada
        
        -- JSON completo de características extra
        -- a.atributosExtra       
    FROM Activos a
    -- INNER JOIN para los catálogos obligatorios 
    INNER JOIN Tipos t ON a.idTipo = t.idTipo
    INNER JOIN Marcas m ON a.idMarca = m.idMarca
    INNER JOIN Ubicaciones u ON a.idUbicacion = u.idUbicacion 
    INNER JOIN Estados e ON a.idEstado = e.idEstado
    -- LEFT JOIN para el catálogo opcional
    LEFT JOIN Personas p ON a.idPersona = p.idPersona
    WHERE a.`idActivo`=pId;
END//
DELIMITER ;

-- =========================================================
-- PRUEBAS DEL PROCEDIMIENTO DE HISTORIAL
-- =========================================================
-- CALL sp_verHistorialActivo(1);

CALL sp_verHistorialFechas('2026-09-01 00:00:00', '2026-10-01 00:00:00');


DROP VIEW IF EXISTS vw_resumenInventario;
DELIMITER //

CREATE VIEW vw_resumenInventario AS
    SELECT 
        t.nombre AS tipoActivo,
        t.`idTipo`,
        m.nombre AS marca,
        m.`idMarca`,
        COALESCE(a.modelo, 'Genérico / Sin Especificar') AS modelo,
        u.nombre AS ubicacion,
        u.`idUbicacion`,
        e.nombre AS estado,
        e.`idEstado`,
        -- Cálculos de agrupación
        COUNT(a.idActivo) AS cantidadTotal,
        SUM(a.precioUnitario) AS capitalInvertido

    FROM Activos a
    INNER JOIN Tipos t ON a.idTipo = t.idTipo
    INNER JOIN Marcas m ON a.idMarca = m.idMarca
    INNER JOIN Ubicaciones u ON a.idUbicacion = u.idUbicacion 
    INNER JOIN Estados e ON a.idEstado = e.idEstado
    -- La agrupación define qué se considera un "equipo idéntico"
    GROUP BY 
        t.nombre, 
        m.nombre, 
        a.modelo, 
        u.`idUbicacion`, 
        e.nombre; //
DROP VIEW IF EXISTS vw_resumenInventario;

CREATE VIEW vw_resumenInventario AS
WITH RECURSIVE UbicacionRaiz AS (
    -- Caso base: las raíces son su propia raíz
    SELECT idUbicacion, idUbicacion AS idRaiz
    FROM Ubicaciones
    WHERE idUbicacionPadre IS NULL

    UNION ALL
    -- Cada hijo hereda la raíz de su padre
    SELECT u.idUbicacion, ur.idRaiz
    FROM Ubicaciones u
    INNER JOIN UbicacionRaiz ur ON u.idUbicacionPadre = ur.idUbicacion
)
SELECT
    t.nombre AS tipoActivo,
    t.`idTipo`,
    m.nombre AS marca,
    m.`idMarca`,
    COALESCE(a.modelo, 'Genérico / Sin Especificar') AS modelo,
    raiz.nombre AS ubicacion,          -- ahora es la ubicación raíz
    raiz.`idUbicacion`,
    e.nombre AS estado,
    e.`idEstado`,
    COUNT(a.idActivo) AS cantidadTotal,
    SUM(a.precioUnitario) AS capitalInvertido
FROM Activos a
INNER JOIN Tipos t ON a.idTipo = t.idTipo
INNER JOIN Marcas m ON a.idMarca = m.idMarca
INNER JOIN Estados e ON a.idEstado = e.idEstado
INNER JOIN UbicacionRaiz ur ON ur.idUbicacion = a.idUbicacion
INNER JOIN Ubicaciones raiz ON raiz.idUbicacion = ur.idRaiz
GROUP BY
    t.nombre,
    m.nombre,
    a.modelo,
    raiz.idUbicacion,
    raiz.nombre,
    e.nombre; //

DELIMITER ;


-- ===========================================  LISTAR MARCAS
DROP PROCEDURE IF EXISTS sp_listarMarcas;
DELIMITER //
CREATE PROCEDURE sp_listarMarcas(
    IN pEstado CHAR(1)
)
BEGIN
    
    SELECT 
        idMarca, 
        nombre, 
        descripcion, 
        estado
    FROM Marcas
    WHERE pEstado IS NULL OR estado = COALESCE(pEstado,'A')	-- Cuando este creando un Activo recibira 'A', entonces mostrara solo las marcas que estan Activas. Y cuando se quiera listar las m
    ORDER BY nombre ASC;						-- Y cuando se quiera listar las marcas para Altas, bajas y modificaciones, recibira un "null" para mostrar todas.
END//
DELIMITER ;

-- ===========================================  LISTAR PROVEEDORES
DROP PROCEDURE IF EXISTS sp_listarProveedores;
DELIMITER //
CREATE PROCEDURE sp_listarProveedores(
    IN pEstado CHAR(1)
)
BEGIN
    SELECT 
        idProveedor, 
        nombre, 
        direccion, 
        telefono, 
        mail, 
        descripcion, 
        estado
    FROM Proveedores
    WHERE pEstado IS NULL OR estado = COALESCE(pEstado,'A')	-- Misma logica que listar Marcas.
    ORDER BY nombre ASC;
END//
DELIMITER ;

-- ===========================================  LISTAR TIPOS
DROP PROCEDURE IF EXISTS sp_listarTipos;
DELIMITER //
CREATE PROCEDURE sp_listarTipos(
    IN pEstado CHAR(1)
)
BEGIN
    SELECT 
        idTipo, 
        nombre, 
        descripcion, 
        estado
    FROM Tipos
    WHERE pEstado IS NULL OR estado = COALESCE(pEstado,'A')	-- Misma logica que listar Marcas.
    ORDER BY nombre ASC;
END//
DELIMITER ;

-- ============================================= Buscar Id Tipo
DROP PROCEDURE IF EXISTS sp_buscarIdTipo;
DELIMITER //

CREATE PROCEDURE sp_buscarIdTipo(
    IN pId INT
)
BEGIN
    SELECT
        idTipo,
        nombre,
        descripcion,
        estado
    FROM Tipos
    WHERE idTipo = pId;
END//
DELIMITER ;
-- ===========================================  LISTAR UBICACIONES
DROP PROCEDURE IF EXISTS sp_listarUbicaciones;
DELIMITER //
CREATE PROCEDURE sp_listarUbicaciones(
    IN pEstado CHAR(1)
)
BEGIN

    SELECT 
        u1.idUbicacion, 
        u1.nombre, 
        u1.descripcion, 
        u1.estado,
        u1.idUbicacionPadre,
        u1.ruta,
        u2.nombre AS nombreUbicacionPadre
    FROM Ubicaciones u1
    LEFT JOIN Ubicaciones u2 ON u1.idUbicacionPadre = u2.idUbicacion
    WHERE pEstado IS NULL OR u1.estado = COALESCE(pEstado,'A')
    ORDER BY u1.nombre ASC;

END//
DELIMITER ;

-- ===========================================  LISTAR PERSONAS
DROP PROCEDURE IF EXISTS sp_listarPersonas;
DELIMITER //
CREATE PROCEDURE sp_listarPersonas(
    IN pEstado CHAR(1)
)
BEGIN
    SELECT 
        idPersona, 
        nombre, 
        apellido, 
        dni, 
        cargo, 
        estado
    FROM Personas
    WHERE pEstado IS NULL OR estado = COALESCE(pEstado,'A')	-- Misma logica que listar Marcas. 
    ORDER BY nombre ASC, apellido ASC;
END//
DELIMITER ;

-- ===========================================  LISTAR ESTADOS
DROP PROCEDURE IF EXISTS sp_listarEstados;
DELIMITER //
CREATE PROCEDURE sp_listarEstados(
    IN pEstado CHAR(1)
)
BEGIN
    SELECT 
        idEstado, 
        nombre, 
        descripcion, 
        estado
    FROM Estados
    WHERE pEstado IS NULL OR estado = COALESCE(pEstado,'A')	-- Misma logica que listar Marcas.
    ORDER BY nombre ASC;
END//
DELIMITER ;

-- ===========================================  VER DETALLE ACTIVO
DROP PROCEDURE IF EXISTS sp_verDetalleActivo;
DELIMITER //

CREATE PROCEDURE sp_verDetalleActivo(
    IN pIdActivo INT
)
BEGIN
    -- 1. Validacion
    IF pIdActivo IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Debe indicar el ID del activo a consultar';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM Activos WHERE idActivo = pIdActivo) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El activo indicado no existe en el sistema';
    END IF;

    -- 2. Consulta principal
    SELECT 
        a.idActivo,
        a.nombre AS nombreActivo,
        a.numeroSerie,
        a.modelo,
        a.precioUnitario,
        a.fechaRegistro,
        
        -- Datos descriptivos 
        t.nombre AS tipo,
        m.nombre AS marca,
        u.nombre AS ubicacion,
        e.nombre AS estado,
        CONCAT(p.nombre, ' ', p.apellido) AS personaAsignada,
        
        -- Recorre las filas de 'Valores' y convertirlas en un solo JSON
        COALESCE(
            (
                SELECT JSON_OBJECTAGG(atr.nombre, v.valor)
                FROM Valores v
                INNER JOIN Atributos atr ON v.idAtributo = atr.idAtributo
                WHERE v.idActivo = a.idActivo
            ), 
            JSON_OBJECT() -- Devuelve un objeto vacío {} si el activo no tiene atributos
        ) AS atributosDinamicos
        
    FROM Activos a
    INNER JOIN Tipos t ON a.idTipo = t.idTipo
    INNER JOIN Marcas m ON a.idMarca = m.idMarca
    INNER JOIN Ubicaciones u ON a.idUbicacion = u.idUbicacion
    INNER JOIN Estados e ON a.idEstado = e.idEstado
    LEFT JOIN Personas p ON a.idPersona = p.idPersona
    
    WHERE a.idActivo = pIdActivo;

END//
DELIMITER ;


DROP PROCEDURE IF EXISTS sp_listarValoresActivo;
DELIMITER //

CREATE PROCEDURE sp_listarValoresActivo(
    IN pIdActivo INT
)
BEGIN
    SELECT 
    --    a.nombre AS nombreActivo,
        atr.nombre AS Atributo,
        atr.`idAtributo`, 
        v.valor
    FROM Activos a
    INNER JOIN Atributos atr ON a.`idTipo`=atr.`idTipo`
    LEFT JOIN Valores v 
        ON v.idActivo=a.idActivo and v.`idAtributo`=atr.`idAtributo`
    WHERE pIdActivo IS NULL OR a.idActivo = pIdActivo;
END//
DELIMITER ;

DROP PROCEDURE IF EXISTS sp_buscarUsernameUsuario;
DELIMITER //

CREATE PROCEDURE sp_buscarUsernameUsuario(
    IN pUsername VARCHAR(45)
)
BEGIN
    SELECT
        u.idUsuario,
        u.idPersona, 
        u.username, 
        u.password, 
        u.rol, 
        u.estado, 
        p.nombre, 
        p.apellido, 
        p.dni, 
        p.cargo 
    FROM `Usuarios` u
    LEFT JOIN `Personas` p ON u.`idPersona` = p.`idPersona`
    WHERE u.username = pUsername AND u.estado = 'A';
END//
DELIMITER ;

DROP PROCEDURE IF EXISTS sp_buscarIdUsuario;
DELIMITER //

CREATE PROCEDURE sp_buscarIdUsuario(
    IN pId INT
)
BEGIN
    SELECT
        u.idUsuario,
        u.idPersona, 
        u.username, 
        u.password, 
        u.rol, 
        u.estado,
        p.nombre, 
        p.apellido, 
        p.dni, 
        p.cargo
         
    FROM `Usuarios` u
    LEFT JOIN `Personas` p ON u.`idPersona` = p.`idPersona`
    WHERE u.`idUsuario` = pId;
END//
DELIMITER ;

DROP PROCEDURE IF EXISTS sp_buscarPersonaAvanzado;
DELIMITER //

CREATE PROCEDURE sp_buscarPersonaAvanzado(
    -- 1. Búsqueda global de texto
    IN pFiltroTexto VARCHAR(100), 
    
    -- 2. Filtros exactos por catálogos (Opcionales, envían IDs)
    IN pIdPersona INT,
    IN pIdUsuario INT,
    IN pEstado CHAR
)
BEGIN
    IF pFiltroTexto IS NOT NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El filtro de texto para personas no se encuentra implementado, por favor no lo ingrese';
    END IF;
    IF pIdPersona IS NULL AND pIdUsuario IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El id de persona o usuario a buscar son obliagatorios';
    END IF;
    SELECT
        p.nombre, 
        p.apellido, 
        p.dni, 
        p.cargo,
        p.estado,
        u.idUsuario,
        u.idPersona, 
        u.username, 
        u.password, 
        u.rol, 
        u.estado as estadoUsuario   
    FROM `Personas` p
    LEFT JOIN `Usuarios` u on u.`idPersona` = p.`idPersona`
    WHERE (p.`idPersona` = pIdPersona OR  pIdPersona IS NULL ) AND (u.`idUsuario` = pIdUsuario OR pIdUsuario IS NULL )
        AND (pEstado = p.estado OR pEstado IS NULL);      

END//
DELIMITER ;
DROP PROCEDURE IF EXISTS sp_buscarIdPersona;
DELIMITER //

CREATE PROCEDURE sp_buscarIdPersona(
    IN pId INT
)
BEGIN
    SELECT
        p.nombre, 
        p.apellido, 
        p.dni, 
        p.cargo,
        p.estado 
    FROM `Personas` p
    WHERE p.`idPersona` = pId;
END//
DELIMITER ;

-- ============================================= Buscar Id Marca
DROP PROCEDURE IF EXISTS sp_buscarIdMarca;
DELIMITER //

CREATE PROCEDURE sp_buscarIdMarca(
    IN pId INT
)
BEGIN
    SELECT 
        idMarca, 
        nombre, 
        descripcion, 
        estado 
    FROM Marcas
    WHERE idMarca = pId;
END//
DELIMITER ;

-- ============================================= Buscar Id Proveedor
DROP PROCEDURE IF EXISTS sp_buscarIdProveedor;
DELIMITER //
CREATE PROCEDURE sp_buscarIdProveedor(
    IN pId INT
)
BEGIN

    SELECT 
        idProveedor, 
        nombre, 
        direccion, 
        telefono, 
        mail, 
        descripcion, 
        estado 
    FROM Proveedores
    WHERE idProveedor = pId;
END//
DELIMITER ;

DROP PROCEDURE IF EXISTS sp_detalleProveedor;
DELIMITER //
CREATE PROCEDURE sp_detalleProveedor(
    IN pIdProveedor INT,
    IN pFechaInicio DATETIME,
    IN pFechaFin DATETIME,
    IN pTipoDetalle ENUM('Facturas','Mantenimientos')
)
BEGIN
    IF pIdProveedor IS NULL OR NOT EXISTS (SELECT 1 FROM `Proveedores` where `idProveedor`=pIdProveedor) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Debe indicar un proveedor valido';
    END IF;
    IF pFechaInicio IS NOT NULL AND pFechaFin IS NOT NULL AND pFechaInicio > pFechaFin THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La fecha de inicio no puede ser mayor a la fecha de fin';
    END IF;

    SELECT 'Factura' as `tipo` ,a.`idActivo`,a.nombre,f.monto,'-' as `fechaEnvio`,f.fecha as `fechaDevolucion`,f.`idFactura`,NULL as `idMantenimiento`  FROM `Facturas` f 
    LEFT JOIN `Activos` a ON a.`idFactura`=f.`idFactura`
    WHERE 
        -- Filtros dinámicos por rango de fechas
        (pFechaInicio IS NULL OR f.fecha >= pFechaInicio) AND
        (pFechaFin IS NULL OR f.fecha <= pFechaFin) AND 
        f.`idProveedor`= pIdProveedor
    
    UNION
    SELECT 'Mantenimiento',a.`idActivo`,a.nombre,m.`costoTotal`,m.`fechaEnvio`,m.`fechaDevolucion`,NULL ,m.`idMantenimiento`FROM `Mantenimientos` m 
    LEFT JOIN `Activos` a ON a.`idActivo`=m.`idActivo`
    WHERE 
        -- Filtros dinámicos por rango de fechas
        (pFechaInicio IS NULL OR m.`fechaDevolucion` >= pFechaInicio) AND
        (pFechaFin IS NULL OR m.`fechaDevolucion` <= pFechaFin) AND
        m.`idProveedor`=pIdProveedor 
    ORDER BY `fechaDevolucion` DESC;
END//
DELIMITER ;

-- ============================================= Buscar Id Ubicacion

DROP PROCEDURE IF EXISTS sp_buscarIdUbicacion;
DELIMITER //
CREATE PROCEDURE sp_buscarIdUbicacion(
    IN pId INT
)
BEGIN
    SELECT
        idUbicacion,
        idUbicacionPadre,
        nombre,
        descripcion,
        ruta,
        estado
    FROM Ubicaciones
    WHERE idUbicacion = pId
    ;
END//
DELIMITER ;

-- ============================================= Buscar Id Estados

DROP PROCEDURE IF EXISTS sp_buscarIdEstado;
DELIMITER //
CREATE PROCEDURE sp_buscarIdEstado(
    IN pId INT
)
BEGIN
    SELECT
        idEstado,
        nombre,
        descripcion,
        estado
    FROM Estados
    WHERE idEstado = pId;
END//
DELIMITER ;

-- ========================================== Buscar Id Imagen
DROP PROCEDURE IF EXISTS sp_buscarIdImagen;
DELIMITER //
CREATE PROCEDURE sp_buscarIdImagen(
    IN pIdImagen INT
)
BEGIN
    SELECT 
        i.idImagen, 
        i.idActivo, 
        i.ruta, 
        i.estado, 
        i.fecha, 
        i.descripcion,
        a.nombre AS nombreActivo 
    FROM Imagenes i
    LEFT JOIN Activos a ON i.idActivo = a.idActivo
    WHERE i.idImagen = pIdImagen;
END//
DELIMITER ;

-- ========================================== Listar imagenes
DROP PROCEDURE IF EXISTS sp_listarImagenes;
DELIMITER //
CREATE PROCEDURE sp_listarImagenes(
    IN pEstado CHAR(1),
    IN pIdActivo INT
)
BEGIN
    SELECT 
        i.idImagen, 
        i.idActivo, 
        i.ruta, 
        i.estado, 
        i.fecha, 
        i.descripcion,
        a.nombre AS nombreActivo
    FROM Imagenes i
    LEFT JOIN Activos a ON i.idActivo = a.idActivo
    WHERE (pEstado IS NULL OR i.estado = pEstado)
      AND (pIdActivo IS NULL OR i.idActivo = pIdActivo)
    ORDER BY i.fecha DESC;
END//
DELIMITER ;

DROP PROCEDURE IF EXISTS sp_listarAtributos;
DELIMITER //
CREATE PROCEDURE sp_listarAtributos(
    IN pIdTipo INT
)
BEGIN
    SELECT
        a.idAtributo,
        a.idTipo,
        a.nombre,
        a.porDefecto,
        a.obligatorio
    FROM Atributos a
    WHERE pIdTipo IS NULL OR a.idTipo = pIdTipo
    ORDER BY a.obligatorio DESC, a.nombre ASC;
END//
DELIMITER ;
-- ============================================= Buscar Id Atributos

DROP PROCEDURE IF EXISTS sp_buscarIdAtributo;
DELIMITER //
CREATE PROCEDURE sp_buscarIdAtributo(
    IN pId INT
)
BEGIN
    SELECT
        a.idAtributo,
        a.nombre,
        a.`idTipo`,
        t.nombre as "tipo",
        a.obligatorio,
        a.`porDefecto`
    FROM `Atributos` a
    INNER JOIN `Tipos` t
    WHERE idAtributo = pId;
END//
DELIMITER ;

-- ===========================================  LISTAR MANTENIMIENTOS
DROP PROCEDURE IF EXISTS sp_listarMantenimientos;
DELIMITER //

CREATE PROCEDURE sp_listarMantenimientos(
    IN pEstado CHAR(1),
    IN pIdActivo INT
)
BEGIN
    SELECT
        m.idMantenimiento,
        m.idActivo,
        a.nombre AS nombreActivo,
        a.numeroSerie,
        m.idProveedor,
        p.nombre AS nombreProveedor,
        m.fallaReportada,
        m.reparacionRealizada,
        m.fechaEnvio,
        m.fechaDevolucion,
        m.costoTotal,
        m.estado,
        CASE
            WHEN m.fechaDevolucion IS NULL THEN 'En curso'
            ELSE 'Finalizado'
        END AS situacion
    FROM Mantenimientos m
    INNER JOIN Activos a ON a.idActivo = m.idActivo
    INNER JOIN Proveedores p ON p.idProveedor = m.idProveedor
    WHERE (m.estado = pEstado OR pEstado IS NULL)
      AND (pIdActivo IS NULL OR m.idActivo = pIdActivo)
    ORDER BY m.fechaEnvio DESC, m.idMantenimiento DESC;
END//
DELIMITER ;

DROP PROCEDURE IF EXISTS sp_buscarIdMantenimiento;
DELIMITER //
CREATE PROCEDURE sp_buscarIdMantenimiento(
    IN pIdMantenimiento INT
)
BEGIN
    SELECT 
        m.idMantenimiento,
        m.idActivo,
        a.nombre AS nombreActivo,
        a.numeroSerie,
        m.idProveedor,
        p.nombre AS nombreProveedor,
        m.fallaReportada,
        m.reparacionRealizada,
        m.fechaEnvio,
        m.fechaDevolucion,
        m.costoTotal,
        m.estado,
        CASE
            WHEN m.fechaDevolucion IS NULL THEN 'En curso'
            ELSE 'Finalizado'
        END AS situacion
    FROM Mantenimientos m
    LEFT JOIN Activos a ON m.idActivo = a.idActivo
    LEFT JOIN `Proveedores` p ON m.`idProveedor` = p.`idProveedor`
    WHERE m.idMantenimiento = pIdMantenimiento;
END//
DELIMITER ;

DROP PROCEDURE IF EXISTS sp_listarComponentesActivo;
DELIMITER //
CREATE PROCEDURE sp_listarComponentesActivo(
    IN pIdActivo INT
)
BEGIN
    SELECT 
        comp.idActivo,
        comp.nombre AS `nombre del activo`,
        comp.numeroSerie,
        comp.modelo,
        comp.precioUnitario,
        comp.fechaRegistro,
        
        
        -- Nombres legibles de los catálogos para el frontend
        t.nombre AS tipo,
        comp.idTipo,
        m.nombre AS marca,
        comp.idMarca,
        u.nombre AS ubicacion,
        comp.idUbicacion,
        e.nombre AS estado,
        comp.idEstado
    FROM `Activos` a
    INNER JOIN `Activos` comp ON a.`idActivo` = comp.compone
    INNER JOIN `Tipos` t ON comp.`idTipo` = t.`idTipo`
    INNER JOIN `Marcas` m ON comp.`idMarca` = m.`idMarca`
    INNER JOIN `Ubicaciones` u ON comp.`idUbicacion` = u.`idUbicacion`
    INNER JOIN `Estados` e ON e.`idEstado`=comp.`idEstado`
    WHERE a.`idActivo` = pIdActivo;
    
END//
DELIMITER ;

-- ===========================================  LISTAR USUARIOS
DROP PROCEDURE IF EXISTS sp_listarUsuarios;
DELIMITER //
CREATE PROCEDURE sp_listarUsuarios(
    IN pEstado CHAR(1)
)
BEGIN
    SELECT 
        u.idUsuario,
        u.username,
        u.rol,
        u.estado,
        u.idPersona,
        p.nombre AS nombrePersona,
        p.apellido AS apellidoPersona,
        p.dni AS dniPersona,
        p.cargo AS cargoPersona
        -- NUNCA devolvemos el password en los listados generales por seguridad
    FROM Usuarios u
    INNER JOIN Personas p ON u.idPersona = p.idPersona
    WHERE pEstado IS NULL OR u.estado = pEstado
    ORDER BY u.username ASC;
END//
DELIMITER ;