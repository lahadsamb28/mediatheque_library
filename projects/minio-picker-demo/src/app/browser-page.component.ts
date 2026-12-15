import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { MinioFileBrowserComponent, MinioFileSelection } from 'minio-file-picker';

@Component({
  selector: 'app-browser-page',
  standalone: true,
  imports: [CommonModule, MinioFileBrowserComponent],
  templateUrl: './browser-page.component.html',
  styleUrl: './browser-page.component.scss'
})
export class BrowserPageComponent {
  onFileSelected(selection: MinioFileSelection): void {
    console.info('[minio-picker-demo] resourceId sélectionné dans le catalogue :', selection.file.resourceId);
  }
}
