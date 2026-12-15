/*
 * Public API Surface of minio-file-picker
 */

export { MinioFilePickerService, MINIO_FILE_PICKER_CONFIG, provideMinioFilePickerConfig } from './lib/minio-file-picker.service';
export type {
  MinioFilePickerConfig,
  MinioFileSelection,
  MinioLibraryFile,
  MinioLibraryPage
} from './lib/minio-file-picker.service';
export { MinioFilePickerComponent } from './lib/minio-file-picker.component';
export { MinioFileBrowserComponent } from './lib/minio-file-browser.component';
