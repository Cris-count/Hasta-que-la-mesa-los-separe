import { Routes } from '@angular/router';
import { DESIGN_SYSTEM_SCREEN, PROGRAM } from './core/navigation/program';

/**
 * Rutas derivadas del programa de la velada.
 * Las pantallas aún no construidas muestran una página honesta de
 * «escena en preparación» con lo que incluirán y su fase.
 */
const pending = PROGRAM.filter((s) => s.status === 'en-preparacion').map((s) => ({
  path: s.path,
  title: `${s.title} · Hasta que la mesa los separe`,
  data: { screen: s },
  loadComponent: () => import('./features/coming-soon/coming-soon').then((m) => m.ComingSoon),
}));

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Hasta que la mesa los separe',
    loadComponent: () => import('./features/landing/landing').then((m) => m.Landing),
  },
  {
    path: DESIGN_SYSTEM_SCREEN.path,
    title: 'Sistema de diseño · Hasta que la mesa los separe',
    loadComponent: () => import('./features/design-system/design-system').then((m) => m.DesignSystem),
  },
  {
    path: 'historia',
    title: 'Historia del problema · Hasta que la mesa los separe',
    loadComponent: () => import('./features/story/story').then((m) => m.Story),
  },
  {
    path: 'familia',
    title: 'La familia imposible · Hasta que la mesa los separe',
    loadComponent: () => import('./features/characters/gallery/gallery').then((m) => m.Gallery),
  },
  {
    path: 'relaciones',
    title: 'Mapa de relaciones · Hasta que la mesa los separe',
    loadComponent: () => import('./features/relationships/relationship-map').then((m) => m.RelationshipMap),
  },
  {
    path: 'reglas',
    title: 'Las reglas de la boda · Hasta que la mesa los separe',
    loadComponent: () => import('./features/rules/rules-page').then((m) => m.RulesPage),
  },
  {
    path: 'aprende',
    title: 'El algoritmo al rescate · Hasta que la mesa los separe',
    loadComponent: () => import('./features/lab/lab-page').then((m) => m.LabPage),
  },
  {
    path: 'salon',
    title: 'El salón · Hasta que la mesa los separe',
    loadComponent: () => import('./features/salon/salon-page').then((m) => m.SalonPage),
  },
  {
    path: 'simulador',
    title: 'Panel del simulador · Hasta que la mesa los separe',
    loadComponent: () => import('./features/simulator/simulator-page').then((m) => m.SimulatorPage),
  },
  {
    path: 'visualizador',
    title: 'Visualizador del algoritmo · Hasta que la mesa los separe',
    loadComponent: () => import('./features/simulator/visualizer-page').then((m) => m.VisualizerPage),
  },
  {
    path: 'resultados',
    title: '¡Que vivan los novios! · Hasta que la mesa los separe',
    loadComponent: () => import('./features/results/results-page').then((m) => m.ResultsPage),
  },
  {
    path: 'detras-del-algoritmo',
    title: 'Detrás del algoritmo · Hasta que la mesa los separe',
    loadComponent: () => import('./features/behind/behind-page').then((m) => m.BehindPage),
  },
  {
    path: 'salon/prototipo',
    title: 'Prototipo de rendimiento del salón · Hasta que la mesa los separe',
    loadComponent: () => import('./features/salon/prototype/render-prototype').then((m) => m.RenderPrototype),
  },
  ...pending,
  { path: '**', redirectTo: '' },
];
