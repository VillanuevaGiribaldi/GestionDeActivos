import fs from "node:fs/promises";
import path from "node:path";
import mysql from "mysql2/promise";
const inicializarDemo = async ()=> {
    // Uso: node src/scripts/ejecutarSql.js ruta/al/archivo.sql
    const archivo = process.argv[2];
    if (!archivo) {
        console.error("Uso: node src/scripts/ejecutarSql.js <archivo.sql>");
        process.exit(1);
    }

    // Divide el script respetando los bloques "DELIMITER"
    function dividirSentencias(sql) {
        const sentencias = [];
        let delimitador = ";";
        let buffer = "";

        for (const linea of sql.split(/\r?\n/)) {
            const m = linea.match(/^\s*DELIMITER\s+(\S+)\s*$/i);
            if (m) {
                if (buffer.trim()) sentencias.push(buffer.trim());
                buffer = "";
                delimitador = m[1];
                continue;
            }

            buffer += linea + "\n";

            if (buffer.trimEnd().endsWith(delimitador)) {
                const sentencia = buffer.trimEnd().slice(0, -delimitador.length).trim();
                if (sentencia) sentencias.push(sentencia);
                buffer = "";
            }
        }
        if (buffer.trim()) sentencias.push(buffer.trim());
        return sentencias;
    }

    const sql = await fs.readFile(path.resolve(archivo), "utf8");
    const sentencias = dividirSentencias(sql);

    const conexion = await mysql.createConnection({
        host: process.env.DB_HOSTNAME,
        user: "root",
        password: process.env.MYSQL_ROOT_PASSWORD,
        database: process.env.MYSQL_DATABASE,
        charset: "utf8mb4",
    });

    try {
        for (const [i, s] of sentencias.entries()) {
            try {
                await conexion.query(s);
            } catch (error) {
                console.error(`Error en la sentencia #${i + 1}:\n${s.slice(0, 200)}\n`);
                throw error;
            }
        }
        console.log(`OK: ${sentencias.length} sentencias ejecutadas`);
    }catch (error){
        console.log(error)
    } finally {
        await conexion.end();
    }
}

export {inicializarDemo}