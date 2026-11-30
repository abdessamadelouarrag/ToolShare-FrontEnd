import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import {fileURLToPath, pathToFileURL} from "node:url";
import path from "node:path";
import connectDB from "./src/config/db.js";
import authRouter from "./src/routes/authRouter.js";
import profileRouter from "./src/routes/profileRouter.js";
import installationRouter from "./src/routes/installationRouter.js";
import {errorHandler} from "./src/middlewares/errorHandler.js";
import {cors} from './src/middlewares/cors.js';
import {verifyToken} from './src/middlewares/verifyToken.js';
import {allowRoles} from './src/middlewares/permissions.js';
import magasinRouter from './src/routes/magasinRouter.js';
import materielRouter from './src/routes/materielRouter.js';
import reservationRouter from './src/routes/reservationRouter.js';
import utilisateurRouter from './src/routes/utilisateurRouter.js';
import {dashboard} from './src/controllers/dashboardController.js';
import './src/models/index.js';
const publicDirectory = fileURLToPath(new URL('./public/', import.meta.url));
const port = process.env.PORT || 3000;

export function createApp({frontendDirectory = publicDirectory} = {}) {
    const app = express();
    const indexPath = path.join(frontendDirectory, 'index.html');

    app.use(cors);
    app.use(express.json({limit: '100kb'}));

    app.get("/api", (req, res) => {
        res.json({message: "Welcome To ToolShare"});
    });

    app.get("/health", (req, res) => {
        const connected = mongoose.connection.readyState === 1;
        res.status(connected ? 200 : 503).json({
            status: connected ? "ok" : "unavailable",
            database: connected ? "connected" : "disconnected"
        });
    });

    app.use("/api/auth", authRouter);
    app.use("/api/profile", profileRouter);
    app.use("/api/installation", installationRouter);
    app.use('/api/magasins', verifyToken, magasinRouter);
    app.use('/api/materiels', verifyToken, materielRouter);
    app.use('/api/reservations', verifyToken, reservationRouter);
    app.use('/api/utilisateurs', verifyToken, utilisateurRouter);
    app.get('/api/dashboard', verifyToken, allowRoles('ADMIN', 'GESTIONNAIRE'), dashboard);

    // The Vite build must be served before the final 404 handler.
    app.use(express.static(frontendDirectory, {
        setHeaders(res, filename) {
            if (filename === indexPath) res.set('Cache-Control', 'no-cache');
        },
    }));
    // React owns page URLs; API, health and missing assets keep their HTTP errors.
    app.get(/^(?!\/(?:api|health|assets)(?:\/|$)).*/, (req, res, next) => {
        if (path.extname(req.path)) return next();
        res.sendFile(indexPath, {headers: {'Cache-Control': 'no-cache'}}, error => {
            if (!error) return;
            if (error.status === 404 || error.code === 'ENOENT') return next();
            next(error);
        });
    });
    app.use((req, res) => res.status(404).json({message_error: 'Route introuvable.'}));
    app.use(errorHandler);
    return app;
}

const app = createApp();

async function startServer(){
    try{
        if(!process.env.JWT_SECRET){
            throw new Error("JWT_SECRET est obligatoire dans .env !");
        }
        await connectDB();
        await Promise.all(Object.values(mongoose.models).map(Model => Model.init()));
        app.listen(port, "0.0.0.0", () => {
            console.log(`Server start in port ${port}`);
        });
    }catch(error){
        console.error(error);
        process.exit(1);
    }
}

if(process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href){
    startServer();
}

export default app;
