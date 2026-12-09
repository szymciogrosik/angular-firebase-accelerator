# Angular 21+ Strict Clean Code Standards

## General rules
- If you are changing some general approach, like using "signals" instead "promises" then scan whole application and fix all related issues
- Always inject services by inject(...) pattern, never by constructor
- always when loading data (when page is open and data could not be fetched yet), do the same modern loading, use the "skeleton-loader" class with general placeholder skeleton.component
- Omit `standalone: true` in `@Component` / `@Directive` / `@Pipe` decorators (standalone is the default in Angular 19+).
- Always split new components into separate `.ts`, `.scss`, and `.html` files.
- **Always use `RedirectionEnum` for routing**: Never hardcode route path strings in route definitions (`src/app/app.routes.ts`), `redirectTo`, `routerLink`, or `router.navigate(...)` calls. Always define new paths in `src/utils/redirection.enum.ts` (`RedirectionEnum`) and compose full paths using `RedirectionEnum.SEP` and the enum entries.
- **Mandatory Self-Review Before Finishing**: After implementing any code change, always perform a thorough review of your own diff (check for dead code, unused imports/components, missing tests, rule violations, hardcoded colors/routes, and edge cases). Fix every issue and leftover related to your changes before considering the task complete. If you notice any unrelated issues outside the scope of your changes, do not modify them silently — report them and ask the user whether to fix them.

## Modern Control Flow
- Strictly use built-in control flow (`@if`, `@for`, `@switch`).
- Ban legacy directives (`*ngIf`, `*ngFor`, `*ngSwitch`).
- Always use `track` in `@for` loops with unique primitive identifiers. Avoid tracking by object reference unless necessary.

## Component API & Immutability
- Ban `@Input()`, `@Output()`, and `@ViewChild()`. Use Signal-based functions: `input()`, `input.required()`, `output()`, `viewChild()`.
- Enforce `Readonly` and `ReadonlyArray` for all data models and interface definitions to prevent accidental mutation.

## Signal Anti-Patterns
- **No state mutation in effects**: Never call `.set()` or `.update()` inside an `effect()`. Effects are strictly for side effects (e.g., DOM manipulation, logging, syncing with Web Storage). When derived state must be writable or resettable when an input/source signal changes, use `linkedSignal()` instead.
- **Untracked reads**: Use `untracked()` when reading a Signal inside a `computed` or `effect` if that read should not trigger a re-evaluation.

## Code Example
```typescript
import {Component, ChangeDetectionStrategy, inject, input, output, computed, effect, untracked} from '@angular/core';
import {LoggerService} from '../_services/logger/logger.service';

export interface UserDTO {
  readonly id: string;
  readonly name: string;
  readonly permissions: ReadonlyArray<string>;
}

@Component({
  selector: 'app-user-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './user-card.component.html',
  styleUrl: './user-card.component.scss'
})
export class UserCardComponent {
  private readonly logger = inject(LoggerService);

  // Strict Signal API
  readonly user = input.required<UserDTO>();
  readonly isActive = input(false);
  readonly actionTriggered = output<string>();

  // Derived state
  readonly hasAdminRights = computed(() => this.user().permissions.includes('ADMIN'));

  constructor() {
    effect(() => {
      // Reacts ONLY to 'isActive' changes.
      // Reading 'user' is untracked to avoid unnecessary executions if only the user object updates.
      const activeState = this.isActive();
      const currentId = untracked(this.user).id;
      
      this.logger.debug(`State changed for ${currentId}: Active=${activeState}`);
    });
  }

  onActionClick(): void {
    this.actionTriggered.emit(this.user().id);
  }
}
