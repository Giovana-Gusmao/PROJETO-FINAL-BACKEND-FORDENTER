import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastService } from './core/toast.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    <router-outlet />
    <div class="toasts" aria-live="polite">
      @for (t of toasts.itens(); track t.id) {
        <div class="toast" [class.erro]="t.tipo === 'erro'" [class.alerta]="t.tipo === 'alerta'">{{ t.texto }}</div>
      }
    </div>
  `,
})
export class App {
  protected toasts = inject(ToastService);
}
