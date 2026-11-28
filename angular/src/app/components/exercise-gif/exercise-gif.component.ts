import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-exercise-gif',
  standalone: true,
  imports: [CommonModule],
  template: `
    <canvas
      #staticCanvas
      class="gif-layer gif-canvas"
      [class.fit-contain]="objectFit === 'contain'"
      [class.is-hidden]="isPlaying && animatedLoaded"
      role="img"
      [attr.aria-label]="alt"></canvas>

    <img
      *ngIf="isPlaying"
      [src]="resolvedSrc"
      [alt]="alt"
      class="gif-layer gif-img"
      [class.fit-contain]="objectFit === 'contain'"
      [class.is-visible]="animatedLoaded"
      draggable="false"
      (load)="onAnimatedLoad()"
      (error)="onAnimatedError()" />
  `,
  styles: [`
    :host {
      display: block;
      position: relative;
      width: 100%;
      height: 100%;
      overflow: hidden;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
    }

    .gif-layer {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .gif-layer.fit-contain {
      object-fit: contain;
    }

    .gif-canvas {
      position: relative;
      z-index: 1;
      transition: opacity 0.12s ease;
    }

    .gif-canvas.is-hidden {
      opacity: 0;
    }

    .gif-img {
      position: absolute;
      inset: 0;
      z-index: 2;
      opacity: 0;
      pointer-events: none;
    }

    .gif-img.is-visible {
      opacity: 1;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExerciseGifComponent implements AfterViewInit, OnChanges, OnDestroy {
  private static frameCache = new Map<string, string>();

  @Input() src = '';
  @Input() fallbackSrc = 'assets/exercises/exercise_1.gif';
  @Input() alt = '';
  @Input() autoplay = false;
  @Input() objectFit: 'cover' | 'contain' = 'cover';
  @Input() playing = false;

  @ViewChild('staticCanvas', { static: true })
  private canvasRef!: ElementRef<HTMLCanvasElement>;

  resolvedSrc = '';
  animatedLoaded = false;

  private isInteracting = false;
  private fallbackTried = false;
  private viewInitialized = false;
  private observer: IntersectionObserver | null = null;
  private isVisibleInViewport = false;
  private activeLoader: HTMLImageElement | null = null;

  constructor(
    private readonly hostRef: ElementRef<HTMLElement>,
    private readonly cdr: ChangeDetectorRef
  ) {}

  get isPlaying(): boolean {
    return this.autoplay || this.playing || this.isInteracting;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['src'] || changes['fallbackSrc']) {
      this.fallbackTried = false;
      this.resolvedSrc = this.src || this.fallbackSrc;
      this.animatedLoaded = false;
      if (this.viewInitialized && !this.autoplay && this.isVisibleInViewport) {
        this.loadStaticFrame();
      }
    }

    if (changes['autoplay'] && this.autoplay) {
      this.cancelStaticLoader();
    }

    if (changes['playing'] && !this.isPlaying) {
      this.animatedLoaded = false;
    }
  }

  ngAfterViewInit(): void {
    this.viewInitialized = true;
    this.resolvedSrc = this.src || this.fallbackSrc;

    if (this.autoplay) {
      return;
    }

    if (typeof IntersectionObserver !== 'undefined') {
      this.observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry && entry.isIntersecting) {
            this.isVisibleInViewport = true;
            this.loadStaticFrame();
            this.observer?.disconnect();
            this.observer = null;
          }
        },
        { rootMargin: '200px' }
      );
      this.observer.observe(this.hostRef.nativeElement);
    } else {
      this.isVisibleInViewport = true;
      this.loadStaticFrame();
    }
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.observer = null;
    this.cancelStaticLoader();
  }

  @HostListener('pointerenter', ['$event'])
  onPointerEnter(event: PointerEvent): void {
    if (this.autoplay || event.pointerType !== 'mouse') {
      return;
    }
    this.isInteracting = true;
    this.cdr.markForCheck();
  }

  @HostListener('pointerleave', ['$event'])
  onPointerLeave(event: PointerEvent): void {
    if (this.autoplay || event.pointerType !== 'mouse') {
      return;
    }
    this.isInteracting = false;
    this.animatedLoaded = false;
    this.cdr.markForCheck();
  }

  @HostListener('touchstart')
  onTouchStart(): void {
    if (this.autoplay) {
      return;
    }
    this.isInteracting = true;
    this.cdr.markForCheck();
  }

  @HostListener('touchend')
  @HostListener('touchcancel')
  onTouchEnd(): void {
    if (this.autoplay) {
      return;
    }
    this.isInteracting = false;
    this.animatedLoaded = false;
    this.cdr.markForCheck();
  }

  onAnimatedLoad(): void {
    this.animatedLoaded = true;
    this.cdr.markForCheck();
  }

  onAnimatedError(): void {
    if (!this.fallbackTried && this.fallbackSrc && this.resolvedSrc !== this.fallbackSrc) {
      this.fallbackTried = true;
      this.resolvedSrc = this.fallbackSrc;
      this.animatedLoaded = false;
      this.cdr.markForCheck();
    }
  }

  private loadStaticFrame(): void {
    const targetSrc = this.resolvedSrc;
    if (!targetSrc) {
      return;
    }

    const cachedDataUrl = ExerciseGifComponent.frameCache.get(targetSrc);
    if (cachedDataUrl) {
      this.drawFromUrl(cachedDataUrl, false);
      return;
    }

    this.drawFromUrl(targetSrc, true);
  }

  private drawFromUrl(url: string, cacheResult: boolean): void {
    this.cancelStaticLoader();

    const img = new Image();
    this.activeLoader = img;

    img.onload = () => {
      if (this.activeLoader !== img) {
        return;
      }
      this.drawImageToCanvas(img);

      if (cacheResult) {
        try {
          const dataUrl = this.canvasRef.nativeElement.toDataURL('image/png');
          ExerciseGifComponent.frameCache.set(url, dataUrl);
        } catch {
          // Ignore tainted canvas errors for cross-origin images; canvas still renders frame 0.
        }
      }

      this.cancelStaticLoader();
    };

    img.onerror = () => {
      if (this.activeLoader !== img) {
        return;
      }
      this.cancelStaticLoader();
      if (!this.fallbackTried && this.fallbackSrc && url !== this.fallbackSrc) {
        this.fallbackTried = true;
        this.resolvedSrc = this.fallbackSrc;
        this.loadStaticFrame();
      }
    };

    img.src = url;
  }

  private drawImageToCanvas(img: HTMLImageElement): void {
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas) {
      return;
    }
    const width = img.naturalWidth || 300;
    const height = img.naturalHeight || 300;

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
    }
  }

  private cancelStaticLoader(): void {
    if (this.activeLoader) {
      this.activeLoader.onload = null;
      this.activeLoader.onerror = null;
      this.activeLoader.src = '';
      this.activeLoader = null;
    }
  }
}
