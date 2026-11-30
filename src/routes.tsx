import { lazy } from 'react';
import type { RouteObject } from 'react-router';
import App, { HomePage, NotFoundPage } from './App';

// Each area loads its own code: the board brings uPlot, the study hub brings KaTeX and marked.
const BoardPage = lazy(() => import('./board/BoardPage'));
const StudyPage = lazy(() => import('./study/StudyPage'));
const UnitPage = lazy(() => import('./study/UnitPage'));
const SimsPage = lazy(() => import('./study/SimsPage'));
const PracticePage = lazy(() => import('./study/PracticePage'));
const ReviewPage = lazy(() => import('./study/ReviewPage'));
const TemplatePage = lazy(() => import('./study/UnitPage').then((m) => ({ default: m.TemplatePage })));

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'board', element: <BoardPage /> },
      { path: 'study', element: <StudyPage /> },
      { path: 'study/template', element: <TemplatePage /> },
      { path: 'study/sims', element: <SimsPage /> },
      { path: 'study/sims/:id', element: <SimsPage /> },
      { path: 'study/:unit', element: <UnitPage /> },
      { path: 'practice', element: <PracticePage /> },
      { path: 'practice/review', element: <ReviewPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
