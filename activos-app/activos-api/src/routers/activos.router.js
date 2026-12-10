import { Router } from "express";
import { 
    nuevoActivo, 
    getActivo, 
    listarActivos, 
    modificarActivo,
    modificarValorActivo, 
    resumenActivos,
    bajaActivo,
    altaActivo 
} from '../controllers/activos.controller.js';
import { authDefault, authView } from "../controllers/auth.controller.js";

const router = Router();

router.route('/').post(authView, listarActivos);
router.route('/resumen').get(authView, resumenActivos);
router.route('/:id').get(authView, getActivo);

router.route('/nuevo').post(authDefault, nuevoActivo);
router.route('/:id').put(authDefault, modificarActivo);
router.route('/:id/valor').put(authDefault, modificarValorActivo);
router.route('/:id/alta').put(authDefault, altaActivo);

// Borrado Lógico con Historial
router.route('/:id').delete(authDefault, bajaActivo);



export default router;