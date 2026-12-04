/**
 * Iconografía propia «Romance y caos»: retícula de 24 px, trazo 1.6,
 * terminaciones redondeadas. Cada entrada es una lista de formas:
 *   'c:cx,cy,r' → círculo · cualquier otra cadena → atributo d de <path>.
 */
export const ICONS = {
  // Identidad
  anillos: ['c:9,14.5,5.2', 'c:15,14.5,5.2', 'M10.4 5.6 12 3.4l1.6 2.2L12 7.6Z'],
  mesa: ['c:12,12,4.4', 'c:12,3.6,1.4', 'c:19.3,7.8,1.4', 'c:19.3,16.2,1.4', 'c:12,20.4,1.4', 'c:4.7,16.2,1.4', 'c:4.7,7.8,1.4'],
  silla: ['M7 21v-8M17 21v-8M6 13h12', 'M8 13V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v8'],
  invitado: ['c:12,8,3.6', 'M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6'],
  invitados: ['c:9,8.5,3.2', 'M3 19c.7-3.4 3.1-5.3 6-5.3s5.3 1.9 6 5.3', 'M15.5 5.6a3.2 3.2 0 0 1 0 6', 'M17.5 13.9c1.8.6 3 2.4 3.5 5.1'],
  corazon: ['M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z'],
  copa: ['M8 3h8l-.6 6.2a3.4 3.4 0 0 1-6.8 0L8 3Z', 'M12 12.8V20M9 20.5h6'],
  rosa: ['c:12,8.5,3.6', 'M12 6.6c1 .4 1.4 1.4 1 2.4', 'M12 12.1V21', 'M12 16.5c-2.6 0-4.2-1.4-4.8-3.6 2.3 0 4 1.1 4.8 3.6Z', 'M12 18c2.2 0 3.6-1.2 4.1-3.1-2 0-3.4 1-4.1 3.1Z'],
  sello: ['c:12,12,8.6', 'c:12,12,5.6', 'M12 3.4v1.6M12 19v1.6M3.4 12H5M19 12h1.6'],

  // Restricciones
  conflicto: ['M13 2.5 5.5 13.5h6l-1 8 8-11.2h-6L13 2.5Z'],
  grave: ['M13 2.5 5.5 13.5h6l-1 8 8-11.2h-6L13 2.5Z', 'M2.6 9a10 10 0 0 0 0 6', 'M21.4 9a10 10 0 0 1 0 6'],
  union: ['M10 13.5a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1 1', 'M14 10.5a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1-1'],
  menor: ['c:8.5,7,2.6', 'M4 19c.5-3 2.2-5 4.5-5s4 2 4.5 5', 'c:16.5,10.6,1.9', 'M13.8 19c.3-2.2 1.3-3.8 2.7-3.8s2.4 1.6 2.7 3.8'],
  ubicacion: ['M12 21s-6.5-5.4-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.6 12 21 12 21Z', 'c:12,10,2.3'],
  capacidad: ['c:12,12,8.5', 'M12 3.5v8.5l6 6'],

  // Eventos del algoritmo
  eleccion: ['M6 3.5v17', 'M6 9.5a5 5 0 0 0 5 5h7.5', 'M15.5 11.5l3 3-3 3'],
  valido: ['M4.5 12.5l5 5L19.5 7'],
  poda: ['c:6,7,2.6', 'c:6,17,2.6', 'M8.2 8.6 20 17', 'M8.2 15.4 20 7'],
  retroceso: ['M9 14 4 9l5-5', 'M4 9h10.5a5.5 5.5 0 0 1 0 11H11'],
  reubicacion: ['M7 4 3 8l4 4', 'M3 8h13', 'M17 12l4 4-4 4', 'M21 16H8'],
  disponible: ['c:12,12,7.6', 'c:12,12,1.3'],

  // Estructuras y academia
  arbol: ['c:12,4.6,2', 'c:6,19.4,2', 'c:12,19.4,2', 'c:18,19.4,2', 'M12 6.6v10.8M12 11H6v6.4M12 11h6v6.4'],
  pila: ['M4 8l8-4 8 4-8 4-8-4Z', 'M4 12l8 4 8-4', 'M4 16l8 4 8-4'],
  codigo: ['M8.5 7 3.5 12l5 5', 'M15.5 7l5 5-5 5', 'M13.5 4.5l-3 15'],
  libro: ['M4 5.5C6.5 4 9.5 4 12 5.5v14C9.5 18 6.5 18 4 19.5v-14Z', 'M20 5.5C17.5 4 14.5 4 12 5.5v14c2.5-1.5 5.5-1.5 8 0v-14Z'],
  grafo: ['c:5.5,6,2', 'c:18.5,6,2', 'c:12,18,2', 'M7.3 7.2l3.7 8.9', 'M16.7 7.2 13 16.1', 'M7.5 6h9'],
  historial: ['c:12,12,8.6', 'M12 7.4V12l3.2 2'],

  // Reproducción
  reproducir: ['M7.5 4.8v14.4L19 12 7.5 4.8Z'],
  pausar: ['M8.5 5v14', 'M15.5 5v14'],
  'paso-adelante': ['M6 5.5v13l8.5-6.5L6 5.5Z', 'M18 5.5v13'],
  'paso-atras': ['M18 5.5v13L9.5 12 18 5.5Z', 'M6 5.5v13'],
  velocidad: ['M4.4 17.5a8.6 8.6 0 1 1 15.2 0', 'M12 13.6l4.2-5', 'c:12,13.6,1.3'],
  reiniciar: ['M4.2 12a7.8 7.8 0 1 0 2.5-5.7', 'M4.2 4v4.6h4.6'],

  // Interfaz
  agregar: ['M12 5v14', 'M5 12h14'],
  buscar: ['c:10.5,10.5,6.2', 'M15.2 15.2 20 20'],
  filtro: ['M4 5h16l-6 7.5V19l-4 1.6v-8.1L4 5Z'],
  cerrar: ['M6 6l12 12', 'M18 6 6 18'],
  menu: ['M4 7h16', 'M4 12h16', 'M4 17h10'],
  flecha: ['M5 12h14', 'M13 6l6 6-6 6'],
  'flecha-izquierda': ['M19 12H5', 'M11 6l-6 6 6 6'],
  chevron: ['M9 6l6 6-6 6'],
  info: ['c:12,12,8.6', 'M12 11v5.4', 'M12 7.7v.1'],
  'zoom-mas': ['c:10.5,10.5,6.2', 'M15.2 15.2 20 20', 'M7.8 10.5h5.4', 'M10.5 7.8v5.4'],
  'zoom-menos': ['c:10.5,10.5,6.2', 'M15.2 15.2 20 20', 'M7.8 10.5h5.4'],
  mover: ['M12 3v18', 'M3 12h18', 'M9.6 5.4 12 3l2.4 2.4', 'M9.6 18.6 12 21l2.4-2.4', 'M5.4 9.6 3 12l2.4 2.4', 'M18.6 9.6 21 12l-2.4 2.4'],
  'no-conectado': ['M9 3v4.5', 'M15 3v4.5', 'M7 7.5h10v3a5 5 0 0 1-10 0v-3Z', 'M12 15.5V21', 'M3.5 3.5l17 17'],
  demostracion: ['M4 10h16v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9Z', 'M4 10 3.5 6.8l15.3-2.6.6 3.3', 'M8.5 6.2l2 3.3', 'M13.5 5.4l2 3.4'],
  entrada: ['M14 3.5H6a1 1 0 0 0-1 1V20h9', 'M14 3.5l5 1.6V20h-5V3.5Z', 'M11.5 12v.1'],
  musica: ['M9 18V6l10-2v12', 'c:6.5,18,2.5', 'c:16.5,16,2.5'],
} as const satisfies Record<string, readonly string[]>;

export type IconName = keyof typeof ICONS;

export interface IconShape {
  kind: 'path' | 'circle';
  d?: string;
  cx?: number;
  cy?: number;
  r?: number;
}

const cache = new Map<IconName, IconShape[]>();

export function iconShapes(name: IconName): IconShape[] {
  const hit = cache.get(name);
  if (hit) return hit;
  const shapes: IconShape[] = (ICONS[name] as readonly string[]).map((s) => {
    if (s.startsWith('c:')) {
      const [cx, cy, r] = s.slice(2).split(',').map(Number);
      return { kind: 'circle', cx, cy, r };
    }
    return { kind: 'path', d: s };
  });
  cache.set(name, shapes);
  return shapes;
}
