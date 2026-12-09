import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import fsp from "fs/promises"
import crypto from "node:crypto";

export const UPLOADS_DIR = process.env.UPLOADS_DIR || path.resolve("files");
export const IMG_DIR = `${UPLOADS_DIR}/images`
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(IMG_DIR, { recursive: true })
// Whitelist: la extensión sale del mimetype, NO del nombre que manda el cliente
const EXTENSIONES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
};

const storageImg = multer.diskStorage({
    destination: (req, file, cb) => cb(null, IMG_DIR),
    filename: (req, file, cb) =>
        cb(null, crypto.randomUUID() + EXTENSIONES[file.mimetype]),
});

const upload = multer({
    storage: storageImg,
    limits: { fileSize: 1024 * 1024 * process.env.MAX_FILESIZE_MB }, // 5 MB
    fileFilter: (req, file, cb) => {
        if (EXTENSIONES[file.mimetype]) return cb(null, true);
        cb(new Error("Formato no permitido (solo jpg, png, webp, gif)"));
    },
});

// Middleware que responde 400 si multer falla (archivo grande, formato inválido, etc.)
export const subirArchivoImagen = (req, res, next) => {
    upload.single("imagen")(req, res, (err) => {
        if (err) return res.status(400).json({ message: "Error al subir la imagen", error: err.message });
        
        next();
    });
};

// Eliminar imagen
export const eliminarArchivoImagen = async (filename) => {
    if(!filename) throw new Error("nombre del archivo faltante");
   const filePath = path.resolve(IMG_DIR, filename);
   console.log("path: "+filePath)

    if (path.dirname(filePath) !== path.resolve(IMG_DIR)) {
        throw new Error("Ruta de archivo inválida");
    }
    if (!fs.existsSync(filePath)) {
        return false;
    }
    try {
        await fsp.unlink(filePath);
        return true;
    } catch (error) {
        if (error.code === "ENOENT") return false;
        throw error;
    }

}