import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import certificatesRouter from './modules/certificates/certificates.routes';
process.on('uncaughtException', (err) => {
  console.error('Error no capturado:', err);
});

process.on('unhandledRejection', (reason) => {
  console.error('Promesa rechazada:', reason);
});

dotenv.config();

const app = express();
const PORT = process.env.PORT ?? 3000;

app.use(cors({ origin: process.env.CORS_ORIGIN }));
app.use(express.json({ limit: '50mb' }));          // 👈 aquí
app.use(express.urlencoded({ limit: '50mb', extended: true })); // 
app.use(express.json());

app.use('/api/certificates', certificatesRouter);

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
  // Mantener el proceso vivo
process.stdin.resume();
});