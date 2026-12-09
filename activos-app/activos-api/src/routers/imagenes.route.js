import { Router } from "express";
import { 
    nuevaImagen, 
    getImagen, 
    listarImagenes, 
    modificarImagen, 
    bajaImagen, 
    altaImagen, 
    eliminarImagen
} from '../controllers/imagenes.controller.js';
import { authDefault, authView } from "../controllers/auth.controller.js";
import { subirArchivoImagen } from "../utils/upload.js";

const router = Router();

router.route('/').get(authView, listarImagenes);

// Escritura restringida a IT
router.route('/nueva').post(authDefault,subirArchivoImagen ,nuevaImagen);
router.route('/:id').get(authView, getImagen);
router.route('/:id').put(authDefault, modificarImagen);

// Manejo de estados
router.route('/:id').delete(authDefault, eliminarImagen);
router.route('/:id/baja').put(authDefault, bajaImagen);
router.route('/:id/alta').put(authDefault, altaImagen);

export default router;