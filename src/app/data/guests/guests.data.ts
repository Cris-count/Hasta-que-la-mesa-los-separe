import { CoupleMember, Guest } from '../../core/models';

/**
 * Los 40 invitados del caso inicial. Todos los personajes son ficticios.
 * Fuente única de verdad: ninguna pantalla debe duplicar esta información.
 * `appearance` alimenta los retratos SVG provisionales (ver CHARACTER_CATALOG.md).
 */
export const GUESTS: readonly Guest[] = [
  // ---------------- Familia de la novia ----------------
  {
    id: 0, name: 'Roberto', relation: 'Papá', family: 'novia', isMinor: false, mood: 'preocupacion',
    situation: 'Divorciado, llega con su nueva esposa',
    appearance: { age: 'adulto', skin: 2, hair: 'lado', hairColor: 'canas', outfit: 'traje', outfitColor: 'chocolate', accessories: ['bigote', 'corbata'],
      features: { head: 'ovalada', nose: 'recta', eyes: 'redondos', eyeSet: 'normales', brows: 'normales', mouth: 'media', mark: 'ninguna' } },
  },
  {
    id: 1, name: 'Patricia', relation: 'Mamá', family: 'novia', isMinor: false, mood: 'enojo',
    situation: 'No soporta a su exesposo ni a su nueva esposa',
    appearance: { age: 'adulto', skin: 2, hair: 'mono', hairColor: 'chocolate', outfit: 'vestido', outfitColor: 'borgona', accessories: ['perlas', 'pendientes'],
      features: { head: 'ovalada', nose: 'recta', eyes: 'almendrados', eyeSet: 'juntos', brows: 'normales', mouth: 'estrecha', mark: 'ninguna' } },
  },
  {
    id: 2, name: 'Marcela', relation: 'Madrastra', family: 'novia', isMinor: false, mood: 'celos',
    situation: 'Antigua amiga de Patricia',
    appearance: { age: 'adulto', skin: 1, hair: 'ondas', hairColor: 'dorado', outfit: 'vestido', outfitColor: 'rosa', accessories: ['pendientes'],
      features: { head: 'ovalada', nose: 'recta', eyes: 'pequenos', eyeSet: 'separados', brows: 'normales', mouth: 'ancha', mark: 'ninguna' } },
  },
  {
    id: 3, name: 'Fernando', relation: 'Padrastro', family: 'novia', isMinor: false, mood: 'tranquilo',
    situation: 'Antiguo amigo de Roberto',
    appearance: { age: 'adulto', skin: 3, hair: 'calvo', hairColor: 'chocolate', outfit: 'traje', outfitColor: 'gris', accessories: ['gafas', 'pajarita'], face: 'redonda',
      features: { head: 'redonda', nose: 'boton', eyes: 'almendrados', eyeSet: 'normales', brows: 'finas', mouth: 'media', mark: 'ninguna' } },
  },
  {
    id: 4, name: 'Camila', relation: 'Hermana', family: 'novia', isMinor: false, mood: 'celos',
    situation: 'Su exnovio llega con su prima',
    appearance: { age: 'joven', skin: 2, hair: 'largo', hairColor: 'chocolate', outfit: 'vestido', outfitColor: 'dorado', accessories: ['pendientes'],
      features: { head: 'ovalada', nose: 'boton', eyes: 'pequenos', eyeSet: 'juntos', brows: 'finas', mouth: 'estrecha', mark: 'ninguna' } },
  },
  {
    id: 5, name: 'Nicolás', relation: 'Hermano', family: 'novia', isMinor: false, mood: 'enojo',
    situation: 'Tiene una pelea económica con su tío',
    appearance: { age: 'joven', skin: 2, hair: 'corto', hairColor: 'chocolate', outfit: 'traje', outfitColor: 'borgona', accessories: ['corbata'],
      features: { head: 'ovalada', nose: 'aguilena', eyes: 'redondos', eyeSet: 'separados', brows: 'finas', mouth: 'ancha', mark: 'ninguna' } },
  },
  {
    id: 6, name: 'Teresa', relation: 'Abuela', family: 'novia', isMinor: false, mood: 'enojo',
    situation: 'Nunca perdonó el divorcio de su hija',
    appearance: { age: 'mayor', skin: 1, hair: 'mono', hairColor: 'canas', outfit: 'vestido', outfitColor: 'chocolate', accessories: ['gafas', 'perlas'],
      features: { head: 'ovalada', nose: 'grande', eyes: 'pequenos', eyeSet: 'normales', brows: 'gruesas', mouth: 'media', mark: 'ojeras' } },
  },
  {
    id: 7, name: 'Eduardo', relation: 'Abuelo', family: 'novia', isMinor: false, mood: 'enojo',
    situation: 'Peleado con su hermano por una herencia',
    appearance: { age: 'mayor', skin: 2, hair: 'calvo', hairColor: 'canas', outfit: 'traje', outfitColor: 'chocolate', accessories: ['bigote', 'pajarita'],
      features: { head: 'redonda', nose: 'recta', eyes: 'redondos', eyeSet: 'juntos', brows: 'gruesas', mouth: 'estrecha', mark: 'ojeras' } },
  },
  {
    id: 8, name: 'Mauricio', relation: 'Tío', family: 'novia', isMinor: false, mood: 'preocupacion',
    situation: 'Tiene numerosas deudas familiares',
    appearance: { age: 'adulto', skin: 3, hair: 'lado', hairColor: 'chocolate', outfit: 'traje', outfitColor: 'dorado', accessories: ['bigote', 'corbata'], face: 'redonda',
      features: { head: 'redonda', nose: 'grande', eyes: 'almendrados', eyeSet: 'separados', brows: 'gruesas', mouth: 'ancha', mark: 'ninguna' } },
  },
  {
    id: 9, name: 'Claudia', relation: 'Tía', family: 'novia', isMinor: false, mood: 'celos',
    situation: 'Exesposa de Mauricio',
    appearance: { age: 'adulto', skin: 3, hair: 'bob', hairColor: 'borgona', outfit: 'vestido', outfitColor: 'chocolate', accessories: ['pendientes'],
      features: { head: 'ovalada', nose: 'respingada', eyes: 'redondos', eyeSet: 'juntos', brows: 'normales', mouth: 'ancha', mark: 'ninguna' } },
  },
  {
    id: 10, name: 'Daniela', relation: 'Prima', family: 'novia', isMinor: false, mood: 'tranquilo',
    situation: 'Sale con el exnovio de Camila',
    appearance: { age: 'joven', skin: 2, hair: 'coleta', hairColor: 'dorado', outfit: 'vestido', outfitColor: 'borgona', accessories: ['pendientes'],
      features: { head: 'ovalada', nose: 'respingada', eyes: 'almendrados', eyeSet: 'separados', brows: 'finas', mouth: 'media', mark: 'ninguna' } },
  },
  {
    id: 11, name: 'Andrés', relation: 'Pareja de Daniela', family: 'novia', isMinor: false, mood: 'preocupacion',
    situation: 'Exnovio de Camila',
    appearance: { age: 'joven', skin: 3, hair: 'rizado', hairColor: 'chocolate', outfit: 'traje', outfitColor: 'marfil', accessories: ['pajarita'],
      features: { head: 'redonda', nose: 'recta', eyes: 'redondos', eyeSet: 'normales', brows: 'finas', mouth: 'ancha', mark: 'ninguna' } },
  },
  {
    id: 12, name: 'Ricardo', relation: 'Tío abuelo', family: 'novia', isMinor: false, mood: 'enojo',
    situation: 'Disputa familiar por propiedades',
    appearance: { age: 'mayor', skin: 2, hair: 'lado', hairColor: 'canas', outfit: 'traje', outfitColor: 'gris', accessories: ['barba', 'gafas'], face: 'alargada',
      features: { head: 'alargada', nose: 'grande', eyes: 'almendrados', eyeSet: 'juntos', brows: 'finas', mouth: 'media', mark: 'ojeras' } },
  },
  {
    id: 13, name: 'Lucía', relation: 'Prima', family: 'novia', isMinor: false, mood: 'sorpresa',
    situation: 'Reveló secretos familiares',
    appearance: { age: 'joven', skin: 4, hair: 'rizado', hairColor: 'chocolate', outfit: 'vestido', outfitColor: 'rosa', accessories: ['pendientes'],
      features: { head: 'redonda', nose: 'recta', eyes: 'pequenos', eyeSet: 'separados', brows: 'finas', mouth: 'estrecha', mark: 'ninguna' } },
  },
  {
    id: 14, name: 'Sofía', relation: 'Sobrina', family: 'novia', isMinor: true, mood: 'sorpresa',
    situation: 'Menor que debe estar con Camila',
    appearance: { age: 'nino', skin: 2, hair: 'coleta', hairColor: 'chocolate', outfit: 'vestido', outfitColor: 'marfil', accessories: ['flor'], face: 'redonda',
      features: { head: 'redonda', nose: 'respingada', eyes: 'almendrados', eyeSet: 'normales', brows: 'gruesas', mouth: 'estrecha', mark: 'ninguna' } },
  },
  {
    id: 30, name: 'Juliana', relation: 'Prima', family: 'novia', isMinor: false, mood: 'celos',
    situation: 'Está enamorada del novio',
    appearance: { age: 'joven', skin: 1, hair: 'ondas', hairColor: 'borgona', outfit: 'vestido', outfitColor: 'borgona', accessories: ['flor', 'pendientes'],
      features: { head: 'redonda', nose: 'boton', eyes: 'pequenos', eyeSet: 'juntos', brows: 'gruesas', mouth: 'media', mark: 'ninguna' } },
  },
  {
    id: 31, name: 'Manuela', relation: 'Prima', family: 'novia', isMinor: false, mood: 'sorpresa',
    situation: 'Es alborotada y conoce todos los secretos',
    appearance: { age: 'joven', skin: 3, hair: 'bob', hairColor: 'chocolate', outfit: 'vestido', outfitColor: 'dorado', accessories: ['gafas'],
      features: { head: 'redonda', nose: 'aguilena', eyes: 'almendrados', eyeSet: 'normales', brows: 'normales', mouth: 'ancha', mark: 'ninguna' } },
  },
  {
    id: 33, name: 'Valeria', relation: 'Prima', family: 'novia', isMinor: false, mood: 'enojo',
    situation: 'Cuando bebe termina discutiendo',
    appearance: { age: 'joven', skin: 2, hair: 'largo', hairColor: 'dorado', outfit: 'vestido', outfitColor: 'chocolate', accessories: ['pendientes'],
      features: { head: 'redonda', nose: 'aguilena', eyes: 'pequenos', eyeSet: 'juntos', brows: 'normales', mouth: 'estrecha', mark: 'ninguna' } },
  },
  {
    id: 35, name: 'Alejandra', relation: 'Prima', family: 'novia', isMinor: false, mood: 'celos',
    situation: 'Cómplice de Juliana',
    appearance: { age: 'joven', skin: 4, hair: 'mono', hairColor: 'chocolate', outfit: 'vestido', outfitColor: 'rosa', accessories: ['pendientes'],
      features: { head: 'redonda', nose: 'grande', eyes: 'redondos', eyeSet: 'separados', brows: 'normales', mouth: 'media', mark: 'ninguna' } },
  },
  {
    id: 37, name: 'Viviana', relation: 'Tía', family: 'novia', isMinor: false, mood: 'enojo',
    situation: 'Critica a todos y desaprueba el matrimonio',
    appearance: { age: 'adulto', skin: 1, hair: 'mono', hairColor: 'borgona', outfit: 'vestido', outfitColor: 'gris', accessories: ['gafas', 'perlas'], face: 'alargada',
      features: { head: 'alargada', nose: 'grande', eyes: 'pequenos', eyeSet: 'normales', brows: 'normales', mouth: 'estrecha', mark: 'ninguna' } },
  },

  // ---------------- Familia del novio ----------------
  {
    id: 15, name: 'Jorge', relation: 'Papá', family: 'novio', isMinor: false, mood: 'tranquilo',
    situation: 'Divorciado, llega con una nueva pareja',
    appearance: { age: 'adulto', skin: 3, hair: 'lado', hairColor: 'chocolate', outfit: 'traje', outfitColor: 'borgona', accessories: ['corbata'],
      features: { head: 'redonda', nose: 'respingada', eyes: 'redondos', eyeSet: 'juntos', brows: 'finas', mouth: 'media', mark: 'ninguna' } },
  },
  {
    id: 16, name: 'Beatriz', relation: 'Mamá', family: 'novio', isMinor: false, mood: 'enojo',
    situation: 'No soporta a Jorge ni a su pareja',
    appearance: { age: 'adulto', skin: 3, hair: 'bob', hairColor: 'chocolate', outfit: 'vestido', outfitColor: 'dorado', accessories: ['perlas'],
      features: { head: 'redonda', nose: 'respingada', eyes: 'pequenos', eyeSet: 'normales', brows: 'normales', mouth: 'media', mark: 'ninguna' } },
  },
  {
    id: 17, name: 'Sandra', relation: 'Madrastra', family: 'novio', isMinor: false, mood: 'celos',
    situation: 'Antigua compañera de trabajo de Beatriz',
    appearance: { age: 'adulto', skin: 2, hair: 'largo', hairColor: 'borgona', outfit: 'vestido', outfitColor: 'borgona', accessories: ['pendientes'],
      features: { head: 'alargada', nose: 'recta', eyes: 'redondos', eyeSet: 'separados', brows: 'normales', mouth: 'estrecha', mark: 'ninguna' } },
  },
  {
    id: 18, name: 'Óscar', relation: 'Padrastro', family: 'novio', isMinor: false, mood: 'enojo',
    situation: 'Rivalidad con Jorge',
    appearance: { age: 'adulto', skin: 4, hair: 'corto', hairColor: 'chocolate', outfit: 'traje', outfitColor: 'chocolate', accessories: ['barba', 'pajarita'], face: 'redonda',
      features: { head: 'redonda', nose: 'boton', eyes: 'redondos', eyeSet: 'normales', brows: 'normales', mouth: 'estrecha', mark: 'ninguna' } },
  },
  {
    id: 19, name: 'Felipe', relation: 'Hermano', family: 'novio', isMinor: false, mood: 'enojo',
    situation: 'Peleado con su primo por un negocio',
    appearance: { age: 'joven', skin: 3, hair: 'lado', hairColor: 'chocolate', outfit: 'traje', outfitColor: 'gris', accessories: ['corbata'],
      features: { head: 'alargada', nose: 'recta', eyes: 'pequenos', eyeSet: 'separados', brows: 'gruesas', mouth: 'media', mark: 'ninguna' } },
  },
  {
    id: 20, name: 'Mariana', relation: 'Hermana', family: 'novio', isMinor: false, mood: 'preocupacion',
    situation: 'Enfrentada con su tía por rumores',
    appearance: { age: 'joven', skin: 3, hair: 'coleta', hairColor: 'chocolate', outfit: 'vestido', outfitColor: 'marfil', accessories: ['pendientes'],
      features: { head: 'alargada', nose: 'boton', eyes: 'almendrados', eyeSet: 'normales', brows: 'gruesas', mouth: 'ancha', mark: 'ninguna' } },
  },
  {
    id: 21, name: 'Gloria', relation: 'Abuela', family: 'novio', isMinor: false, mood: 'enojo',
    situation: 'Peleada con Teresa',
    appearance: { age: 'mayor', skin: 3, hair: 'rizado', hairColor: 'canas', outfit: 'vestido', outfitColor: 'borgona', accessories: ['perlas', 'gafas'], face: 'redonda',
      features: { head: 'redonda', nose: 'aguilena', eyes: 'redondos', eyeSet: 'normales', brows: 'gruesas', mouth: 'media', mark: 'ojeras' } },
  },
  {
    id: 22, name: 'Alberto', relation: 'Abuelo', family: 'novio', isMinor: false, mood: 'preocupacion',
    situation: 'No acepta la nueva pareja de su hija',
    appearance: { age: 'mayor', skin: 3, hair: 'calvo', hairColor: 'canas', outfit: 'traje', outfitColor: 'gris', accessories: ['gafas', 'bigote', 'corbata'],
      features: { head: 'corazon', nose: 'recta', eyes: 'almendrados', eyeSet: 'normales', brows: 'finas', mouth: 'estrecha', mark: 'ojeras' } },
  },
  {
    id: 23, name: 'Verónica', relation: 'Tía', family: 'novio', isMinor: false, mood: 'celos',
    situation: 'Difunde rumores familiares',
    appearance: { age: 'adulto', skin: 2, hair: 'ondas', hairColor: 'chocolate', outfit: 'vestido', outfitColor: 'rosa', accessories: ['pendientes', 'perlas'],
      features: { head: 'alargada', nose: 'aguilena', eyes: 'pequenos', eyeSet: 'juntos', brows: 'finas', mouth: 'ancha', mark: 'ninguna' } },
  },
  {
    id: 24, name: 'Esteban', relation: 'Tío', family: 'novio', isMinor: false, mood: 'preocupacion',
    situation: 'Tiene una deuda pendiente con Mauricio',
    appearance: { age: 'adulto', skin: 2, hair: 'corto', hairColor: 'dorado', outfit: 'traje', outfitColor: 'chocolate', accessories: ['barba', 'corbata'],
      features: { head: 'alargada', nose: 'respingada', eyes: 'redondos', eyeSet: 'normales', brows: 'finas', mouth: 'estrecha', mark: 'ninguna' } },
  },
  {
    id: 25, name: 'Santiago', relation: 'Primo', family: 'novio', isMinor: false, mood: 'celos',
    situation: 'Exsocio de Felipe',
    appearance: { age: 'joven', skin: 1, hair: 'lado', hairColor: 'dorado', outfit: 'traje', outfitColor: 'borgona', accessories: ['pajarita'],
      features: { head: 'alargada', nose: 'respingada', eyes: 'redondos', eyeSet: 'separados', brows: 'gruesas', mouth: 'ancha', mark: 'ninguna' } },
  },
  {
    id: 26, name: 'Isabella', relation: 'Prima', family: 'novio', isMinor: false, mood: 'tranquilo',
    situation: 'Exnovia de Nicolás',
    appearance: { age: 'joven', skin: 2, hair: 'largo', hairColor: 'chocolate', outfit: 'vestido', outfitColor: 'rosa', accessories: ['pendientes', 'flor'],
      features: { head: 'alargada', nose: 'respingada', eyes: 'pequenos', eyeSet: 'juntos', brows: 'gruesas', mouth: 'estrecha', mark: 'ninguna' } },
  },
  {
    id: 27, name: 'Martín', relation: 'Pareja de Isabella', family: 'novio', isMinor: false, mood: 'enojo',
    situation: 'No soporta a Nicolás',
    appearance: { age: 'joven', skin: 4, hair: 'corto', hairColor: 'chocolate', outfit: 'traje', outfitColor: 'chocolate', accessories: ['barba', 'corbata'], face: 'alargada',
      features: { head: 'alargada', nose: 'recta', eyes: 'almendrados', eyeSet: 'separados', brows: 'finas', mouth: 'ancha', mark: 'ninguna' } },
  },
  {
    id: 28, name: 'Carolina', relation: 'Tía', family: 'novio', isMinor: false, mood: 'enojo',
    situation: 'Peleada con su hermana Verónica',
    appearance: { age: 'adulto', skin: 2, hair: 'coleta', hairColor: 'borgona', outfit: 'vestido', outfitColor: 'dorado', accessories: ['gafas'],
      features: { head: 'cuadrada', nose: 'recta', eyes: 'redondos', eyeSet: 'separados', brows: 'finas', mouth: 'media', mark: 'ninguna' } },
  },
  {
    id: 29, name: 'Samuel', relation: 'Sobrino', family: 'novio', isMinor: true, mood: 'sorpresa',
    situation: 'Menor que debe estar con Mariana',
    appearance: { age: 'nino', skin: 3, hair: 'rizado', hairColor: 'chocolate', outfit: 'traje', outfitColor: 'marfil', accessories: ['pajarita'], face: 'redonda',
      features: { head: 'redonda', nose: 'respingada', eyes: 'redondos', eyeSet: 'juntos', brows: 'gruesas', mouth: 'ancha', mark: 'ninguna' } },
  },
  {
    id: 32, name: 'Salomé', relation: 'Prima', family: 'novio', isMinor: false, mood: 'feliz',
    situation: 'Le encanta provocar discusiones',
    appearance: { age: 'joven', skin: 2, hair: 'ondas', hairColor: 'borgona', outfit: 'vestido', outfitColor: 'chocolate', accessories: ['pendientes'],
      features: { head: 'cuadrada', nose: 'boton', eyes: 'redondos', eyeSet: 'juntos', brows: 'normales', mouth: 'media', mark: 'ninguna' } },
  },
  {
    id: 34, name: 'Catalina', relation: 'Amiga de la familia', family: 'novio', isMinor: false, mood: 'celos',
    situation: 'Exnovia de Sebastián',
    appearance: { age: 'joven', skin: 1, hair: 'largo', hairColor: 'dorado', outfit: 'vestido', outfitColor: 'borgona', accessories: ['pendientes', 'perlas'],
      features: { head: 'cuadrada', nose: 'boton', eyes: 'almendrados', eyeSet: 'juntos', brows: 'finas', mouth: 'ancha', mark: 'ninguna' } },
  },
  {
    id: 36, name: 'Daniel', relation: 'Primo', family: 'novio', isMinor: false, mood: 'preocupacion',
    situation: 'Salió simultáneamente con Manuela y Salomé',
    appearance: { age: 'joven', skin: 2, hair: 'rizado', hairColor: 'dorado', outfit: 'traje', outfitColor: 'rosa', accessories: ['pajarita'],
      features: { head: 'cuadrada', nose: 'boton', eyes: 'pequenos', eyeSet: 'separados', brows: 'normales', mouth: 'estrecha', mark: 'ninguna' } },
  },
  {
    id: 38, name: 'Hernán', relation: 'Tío', family: 'novio', isMinor: false, mood: 'enojo',
    situation: 'Reclama antiguas deudas familiares',
    appearance: { age: 'adulto', skin: 3, hair: 'calvo', hairColor: 'chocolate', outfit: 'traje', outfitColor: 'borgona', accessories: ['barba', 'corbata'], face: 'redonda',
      features: { head: 'redonda', nose: 'aguilena', eyes: 'almendrados', eyeSet: 'normales', brows: 'finas', mouth: 'estrecha', mark: 'ninguna' } },
  },
  {
    id: 39, name: 'Gabriela', relation: 'Prima', family: 'novio', isMinor: false, mood: 'celos',
    situation: 'Tuvo una relación secreta con Andrés',
    appearance: { age: 'joven', skin: 4, hair: 'ondas', hairColor: 'chocolate', outfit: 'vestido', outfitColor: 'dorado', accessories: ['pendientes'],
      features: { head: 'cuadrada', nose: 'aguilena', eyes: 'pequenos', eyeSet: 'separados', brows: 'gruesas', mouth: 'ancha', mark: 'ninguna' } },
  },
];

export const COUPLE: readonly CoupleMember[] = [
  {
    key: 'valentina', name: 'Valentina', role: 'La novia', mood: 'feliz',
    description: 'Intenta mantener la calma y evitar que su familia arruine el matrimonio.',
    appearance: { age: 'joven', skin: 2, hair: 'mono', hairColor: 'chocolate', outfit: 'novia', outfitColor: 'marfil', accessories: ['velo', 'flor', 'pendientes'],
      features: { head: 'cuadrada', nose: 'grande', eyes: 'redondos', eyeSet: 'separados', brows: 'gruesas', mouth: 'estrecha', mark: 'ninguna' } },
  },
  {
    key: 'sebastian', name: 'Sebastián', role: 'El novio', mood: 'preocupacion',
    description: 'Comienza a arrepentirse de haber invitado a tanta gente.',
    appearance: { age: 'joven', skin: 2, hair: 'lado', hairColor: 'chocolate', outfit: 'smoking', outfitColor: 'chocolate', accessories: ['pajarita', 'barba'],
      features: { head: 'cuadrada', nose: 'grande', eyes: 'pequenos', eyeSet: 'normales', brows: 'finas', mouth: 'ancha', mark: 'ninguna' } },
  },
];
