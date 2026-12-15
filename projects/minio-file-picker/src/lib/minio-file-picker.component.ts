import {
  AfterViewInit, Component, ElementRef, EventEmitter, Input, OnChanges,
  Output, SimpleChanges, ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MinioFileBrowserComponent } from './minio-file-browser.component';
import { MinioFileSelection } from './minio-file-picker.service';

@Component({
  selector: 'lib-minio-file-picker',
  standalone: true,
  imports: [CommonModule, MinioFileBrowserComponent],
  templateUrl: './minio-file-picker.component.html',
  styleUrls: ['./minio-file-picker.component.scss']
})
export class MinioFilePickerComponent implements OnChanges, AfterViewInit {
  @Input({ required: true }) serviceName!: string;
  @Input() applicationLabel = '';
  @Input() moduleName?: string;
  @Input() open = false;
  @Output() readonly fileSelected = new EventEmitter<MinioFileSelection>();
  @Output() readonly cancelled = new EventEmitter<void>();
  @Output() readonly openChange = new EventEmitter<boolean>();

  @ViewChild('dialog') private dialog?: ElementRef<HTMLElement>;

  selected?: MinioFileSelection;
  mobilePreview = false;
  private previousOpen = false;
  private triggerElement?: HTMLElement;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] && this.open && !this.previousOpen) {
      this.triggerElement = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
      this.previousOpen = true;
      this.selected = undefined;
      this.mobilePreview = false;
      setTimeout(() => this.focusInitial(), 0);
    } else if (changes['open'] && !this.open && this.previousOpen) {
      this.previousOpen = false;
      this.selected = undefined;
      this.triggerElement?.focus();
      this.triggerElement = undefined;
    }
  }

  ngAfterViewInit(): void { if (this.open) this.focusInitial(); }

  onSelectionChange(selection: MinioFileSelection | null): void {
    this.selected = selection ?? undefined;
  }

  confirm(): void {
    if (!this.selected) return;
    this.fileSelected.emit(this.selected);
    this.open = false;
    this.openChange.emit(false);
    this.previousOpen = false;
    this.selected = undefined;
    this.triggerElement?.focus();
  }

  cancel(): void {
    this.cancelled.emit();
    this.open = false;
    this.openChange.emit(false);
    this.previousOpen = false;
    this.selected = undefined;
    this.triggerElement?.focus();
  }

  onBackdrop(event: MouseEvent): void { if (event.target === event.currentTarget) this.cancel(); }

  onDialogKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') { event.preventDefault(); this.cancel(); return; }
    if (event.key !== 'Tab' || !this.dialog) return;
    const focusable = Array.from(this.dialog.nativeElement.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex="0"]'
    )).filter((element) => element.offsetParent !== null);
    if (!focusable.length) { event.preventDefault(); this.dialog.nativeElement.focus(); return; }
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }

  private focusInitial(): void {
    (this.dialog?.nativeElement.querySelector<HTMLInputElement>('input[type="search"]') ?? this.dialog?.nativeElement)?.focus();
  }
}
