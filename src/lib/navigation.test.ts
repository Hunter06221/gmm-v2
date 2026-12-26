import { describe, expect, it } from 'vitest';
import { MOBILE_FIXED, NAV_GROUPS, barraMovil, filtrarMenu, masActivo, resolverActivo, rutaPermitida } from './navigation';

describe('navigation (menú agrupado Fase 1)', () => {
  it('tiene 7 grupos activos (Fase 3 agrega Recursos) sin enlaces a módulos futuros (/capex)', () => {
    const urls = NAV_GROUPS.flatMap((g) => g.items.map((i) => i.to));
    expect(NAV_GROUPS).toHaveLength(7);
    expect(NAV_GROUPS.map((g) => g.id)).toEqual(['inicio', 'activos', 'correctiva', 'preventiva', 'recursos', 'gestion', 'admin']);
    expect(urls).toContain('/compras');
    expect(urls).toContain('/costos');
    expect(urls).toContain('/inventario');
    expect(urls).not.toContain('/capex');
  });

  it('permisos de rutas para los 6 roles según matriz aprobada', () => {
    const ctx = (rol: 'admin' | 'gerencia_operaciones' | 'jefe_mantencion' | 'planificador' | 'mantenimiento' | 'supervisor') => ({ rol, inboxEnabled: true });

    // Administradores: todo
    for (const r of ['admin', 'gerencia_operaciones', 'jefe_mantencion'] as const) {
      expect(rutaPermitida('/usuarios', ctx(r))).toBe(true);
      expect(rutaPermitida('/compras', ctx(r))).toBe(true);
      expect(rutaPermitida('/costos', ctx(r))).toBe(true);
      expect(rutaPermitida('/planes', ctx(r))).toBe(true);
      expect(rutaPermitida('/ordenes', ctx(r))).toBe(true);
      expect(rutaPermitida('/etiquetas', ctx(r))).toBe(true);
    }

    // Planificador y Mantenimiento: sin Usuarios, con Compras, Costos, Planes, Órdenes, Etiquetas
    for (const r of ['planificador', 'mantenimiento'] as const) {
      expect(rutaPermitida('/usuarios', ctx(r))).toBe(false);
      expect(rutaPermitida('/compras', ctx(r))).toBe(true);
      expect(rutaPermitida('/compras/nueva', ctx(r))).toBe(true);
      expect(rutaPermitida('/costos', ctx(r))).toBe(true);
      expect(rutaPermitida('/planes', ctx(r))).toBe(true);
      expect(rutaPermitida('/ordenes', ctx(r))).toBe(true);
      expect(rutaPermitida('/etiquetas', ctx(r))).toBe(true);
    }

    // Supervisor área: Planes, Órdenes y Costos OPEX visuales; SIN Compras, Etiquetas ni Usuarios
    expect(rutaPermitida('/planes', ctx('supervisor'))).toBe(true);
    expect(rutaPermitida('/ordenes', ctx('supervisor'))).toBe(true);
    expect(rutaPermitida('/costos', ctx('supervisor'))).toBe(true);
    expect(rutaPermitida('/reportes', ctx('supervisor'))).toBe(true);
    expect(rutaPermitida('/compras', ctx('supervisor'))).toBe(false);
    expect(rutaPermitida('/compras/123', ctx('supervisor'))).toBe(false);
    expect(rutaPermitida('/etiquetas', ctx('supervisor'))).toBe(false);
    expect(rutaPermitida('/usuarios', ctx('supervisor'))).toBe(false);
  });

  it('resuelve la coincidencia más específica y separa barra móvil fija + Más', () => {
    expect(resolverActivo('/fallas/nueva')).toEqual({ groupId: 'correctiva', to: '/fallas/nueva' });
    expect(resolverActivo('/fallas/f-99')).toEqual({ groupId: 'correctiva', to: '/fallas' });
    expect(resolverActivo('/compras/sol-1')).toEqual({ groupId: 'gestion', to: '/compras' });

    const bm = barraMovil({ rol: 'admin', inboxEnabled: true });
    expect(bm.fijos.map((i) => i.to)).toEqual(MOBILE_FIXED);
    expect(masActivo('/compras', bm.fijos)).toBe(true);
    expect(masActivo('/fallas', bm.fijos)).toBe(false);

    const supMenu = filtrarMenu({ rol: 'supervisor', inboxEnabled: false });
    expect(supMenu.some((g) => g.id === 'admin')).toBe(false);
    expect(supMenu.flatMap((g) => g.items.map((i) => i.to))).not.toContain('/avisos');
  });

  it('Fase 3: «Repuestos y herramientas» visible para Mantención y gestores, oculto para Supervisor (menú, Más móvil y ruta)', () => {
    const ctx = (rol: 'admin' | 'gerencia_operaciones' | 'jefe_mantencion' | 'planificador' | 'mantenimiento' | 'supervisor') => ({ rol, inboxEnabled: true });
    for (const r of ['admin', 'gerencia_operaciones', 'jefe_mantencion', 'planificador', 'mantenimiento'] as const) {
      expect(filtrarMenu(ctx(r)).find((g) => g.id === 'recursos')?.items.map((i) => i.to)).toEqual(['/inventario']);
      expect(barraMovil(ctx(r)).mas.find((g) => g.id === 'recursos')?.items.map((i) => i.to)).toEqual(['/inventario']);
      expect(rutaPermitida('/inventario', ctx(r))).toBe(true);
      expect(rutaPermitida('/inventario/abc', ctx(r))).toBe(true);
    }
    expect(filtrarMenu(ctx('supervisor')).some((g) => g.id === 'recursos')).toBe(false);
    expect(barraMovil(ctx('supervisor')).mas.some((g) => g.id === 'recursos')).toBe(false);
    expect(rutaPermitida('/inventario', ctx('supervisor'))).toBe(false);
    expect(rutaPermitida('/inventario/abc', ctx('supervisor'))).toBe(false);
    expect(resolverActivo('/inventario/abc')).toEqual({ groupId: 'recursos', to: '/inventario' });
  });
});
