/**
 * ============================================================================
 * 📖 PROGRAMACIÓN LITERARIA: PRUEBAS DEL CONTROLADOR RAÍZ (AppController)
 * ============================================================================
 *
 * ¿QUÉ HACE ESTE ARCHIVO?
 * Verifica el punto de entrada básico del servidor Backend en el puerto 4000:
 * 1. `GET /hello`: Responde el saludo estándar de verificación ("Hello World!").
 * 2. `GET /health`: Devuelve el diagnóstico de salud JSON del servicio (`status: 'ok'`).
 * 3. `GET /`: Redirige amablemente al usuario hacia el portal web principal (`http://localhost:3000`).
 * ============================================================================
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AppController } from './app.controller';

describe('Capítulo 0: Diagnóstico de Salud y Puerta Principal del Servidor (AppController)', () => {
  let appController: AppController;

  beforeEach(() => {
    appController = new AppController();
  });

  it('0.1 Debe responder "Hello World!" en la ruta de comprobación rápida (/hello)', () => {
    expect(appController.getHello()).toBe('Hello World!');
  });

  it('0.2 Debe devolver el estado de salud activo del Backend en el puerto 4000 (/health)', () => {
    const salud = appController.getHealth();
    expect(salud).toEqual({
      status: 'ok',
      service: 'Backend IINICIA API',
      port: 4000,
    });
  });

  it('0.3 Debe redirigir la raíz del puerto 4000 hacia el Portal Web Principal en http://localhost:3000', () => {
    const resMock = {
      redirect: vi.fn(),
    } as any;
    appController.getRoot(resMock);
    expect(resMock.redirect).toHaveBeenCalledWith('http://localhost:3000');
  });
});
