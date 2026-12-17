import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';
import {parseFormattedText} from './formatted-text.util';

@Component({
  selector: 'app-formatted-text',
  templateUrl: './formatted-text.component.html',
  styleUrl: './formatted-text.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FormattedTextComponent {
  readonly text = input<string>('');
  protected readonly blocks = computed(() => parseFormattedText(this.text()));
}
