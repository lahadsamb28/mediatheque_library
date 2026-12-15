import { Routes } from '@angular/router';
import { BrowserPageComponent } from './browser-page.component';
import { PickerPageComponent } from './picker-page.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'browser' },
  { path: 'browser', component: BrowserPageComponent },
  { path: 'picker', component: PickerPageComponent },
  { path: '**', redirectTo: 'browser' }
];
