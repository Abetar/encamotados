import { describe, expect, it } from 'vitest';
import { categories, recommendCategory } from '../src/lib/categories';
import { taskInput, taskPatch } from '../src/lib/tasks';

describe('categorías precargadas y recomendación determinística', () => {
  it.each([
    ['pagar renta', 'Casa'], ['PAGAR LA RÉNTA', 'Casa'], ['comprar despensa', 'Compras'],
    ['pagar tarjeta de crédito', 'Finanzas'], ['preparar cotización para el cliente', 'Chamba'],
    ['ir al dentista', 'Salud'], ['vacuna del perro', 'Mascotas'], ['comprar café', 'Compras'],
    ['hablar con mamá', 'Familia'], ['renovar pasaporte', 'Personal'], ['pensar en una idea', 'Otros'],
    ['superar mis expectativas', 'Otros'], ['presentacionista', 'Otros'], ['', 'Otros'],
  ])('clasifica %s como %s', (title, expected) => {
    expect(recommendCategory(title)).toBe(expected);
  });
  it('ofrece categorías antes de crear cualquier pendiente', () => {
    expect(categories).toContain('Casa');
    expect(categories).toContain('Otros');
  });
  it('clasifica en servidor cuando el cliente solo manda título', () => {
    expect(taskInput.parse({ title: 'Pagar renta' }).category).toBe('Casa');
    expect(taskInput.parse({ title: 'Algo desconocido' }).category).toBe('Otros');
  });
  it('respeta selección manual y categorías previas', () => {
    expect(taskInput.parse({ title: 'Pagar renta', category: 'Personal' }).category).toBe('Personal');
    expect(taskPatch.parse({ category: 'Mis proyectos' })).toEqual({ category: 'Mis proyectos' });
  });
  it('editar título o completar no reclasifica datos existentes', () => {
    expect(taskPatch.parse({ title: 'Pagar renta' })).toEqual({ title: 'Pagar renta' });
    expect(taskPatch.parse({ status: 'DONE' })).toEqual({ status: 'DONE' });
  });
});
