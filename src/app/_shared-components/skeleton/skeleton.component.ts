import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';
import {CommonModule} from '@angular/common';

@Component({
  selector: 'app-skeleton',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './skeleton.component.html',
  styleUrl: './skeleton.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SkeletonComponent {
  readonly width = input<string>('100%');
  readonly height = input<string>('20px');
  readonly borderRadius = input<string>('4px');
  readonly appearance = input<'circle' | 'rect'>('rect');

  protected readonly styles = computed(() => {
    const isCircle = this.appearance() === 'circle';
    return {
      width: this.width(),
      height: isCircle ? this.width() : this.height(),
      'border-radius': isCircle ? '50%' : this.borderRadius()
    };
  });
}
