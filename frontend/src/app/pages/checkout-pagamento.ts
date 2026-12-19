import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { mensagemErro } from '../core/erros';
import { Pagamento, Venda } from '../core/models';
import { ToastService } from '../core/toast.service';

type Aba = 'credito' | 'debito' | 'pix';

@Component({
  selector: 'app-checkout-pagamento',
  imports: [CurrencyPipe, ReactiveFormsModule],
  styles: [`
    .abas { display: flex; gap: .4rem; margin: .8rem 0; }
    .abas button { flex: 1; }
    .linha2 { display: grid; grid-template-columns: 1fr 1fr; gap: .7rem; }
    .recusa { background: var(--crit-bg); color: var(--crit-tx); border-radius: 10px; padding: .6rem .8rem; margin-top: .7rem; font-weight: 600; }
    .qr { display: grid; place-items: center; margin: .6rem 0; }
    .qr svg { width: 11rem; height: 11rem; background: #fff; padding: .5rem; border-radius: 10px; }
    .codigo { font-family: ui-monospace, Consolas, monospace; font-size: .75rem; word-break: break-all; }
  `],
  template: `
    <div class="modal-fundo">
      <div class="modal estreito" role="dialog" aria-modal="true" aria-label="Pagamento">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:1rem">
          <h2 style="margin:0">Pagamento · {{ total() | currency:'BRL' }}</h2>
          <button type="button" class="sec mini" aria-label="Fechar pagamento" title="Fechar" [disabled]="carregando()" (click)="cancelar.emit()">&times;</button>
        </div>
        <div class="abas" role="tablist">
          <button type="button" role="tab" [class.sec]="aba() !== 'credito'" (click)="trocar('credito')">Crédito</button>
          <button type="button" role="tab" [class.sec]="aba() !== 'debito'" (click)="trocar('debito')">Débito</button>
          <button type="button" role="tab" [class.sec]="aba() !== 'pix'" (click)="trocar('pix')">Pix</button>
        </div>

        @if (aba() !== 'pix') {
          <form [formGroup]="form" (ngSubmit)="pagarCartao()" novalidate>
            <label>Número do cartão<input formControlName="numero" inputmode="numeric" autocomplete="off" placeholder="0000 0000 0000 0000" (input)="mascara($event, 'numero')"></label>
            <label>Nome no cartão<input formControlName="nome" autocomplete="off" placeholder="Como está no cartão"></label>
            <div class="linha2">
              <label>Validade<input formControlName="validade" inputmode="numeric" autocomplete="off" placeholder="MM/AA" (input)="mascara($event, 'validade')"></label>
              <label>CVV<input formControlName="cvv" inputmode="numeric" autocomplete="off" placeholder="000" (input)="mascara($event, 'cvv')"></label>
            </div>
            @if (aba() === 'credito') {
              <label>Parcelas
                <select formControlName="parcelas">
                  @for (n of parcelas; track n) { <option [value]="n">{{ n }}x de {{ total() / n | currency:'BRL' }}</option> }
                </select>
              </label>
            }
            @if (tentou() && form.invalid) { <p class="erro-campo">Confira número, validade (MM/AA) e CVV.</p> }
            @if (recusa(); as m) { <div class="recusa" role="alert">Pagamento recusado: {{ m }}</div> }
            <button type="submit" class="etiqueta" style="width:100%" [disabled]="carregando()">{{ carregando() ? 'Processando pagamento...' : 'Pagar ' + (total() | currency:'BRL') }}</button>
          </form>
        } @else {
          @if (!pix()) {
            <p class="sub">Gere a cobrança Pix e depois confirme o pagamento como se fosse no app do banco.</p>
            @if (recusa(); as m) { <div class="recusa" role="alert">{{ m }}</div> }
            <button type="button" class="etiqueta" style="width:100%" [disabled]="carregando()" (click)="gerarPix()">{{ carregando() ? 'Gerando Pix...' : 'Gerar Pix' }}</button>
          } @else {
            <div class="qr">
              <svg viewBox="0 0 25 25" shape-rendering="crispEdges" role="img" aria-label="QR Code ilustrativo do Pix">
                @for (c of celulas(); track c) { <rect [attr.x]="c % 25" [attr.y]="(c - c % 25) / 25" width="1" height="1" fill="#111" /> }
              </svg>
            </div>
            <label>Pix Copia e Cola<textarea readonly rows="3" class="codigo" [value]="pix()!.codigoPixCopiaECola ?? ''"></textarea></label>
            <button type="button" class="sec" style="width:100%;margin:.5rem 0" (click)="copiar()">Copiar código</button>
            <p class="sub">Status: aguardando pagamento...</p>
            @if (recusa(); as m) { <div class="recusa" role="alert">{{ m }}</div> }
            <button type="button" class="etiqueta" style="width:100%" [disabled]="carregando()" (click)="confirmarPix()">{{ carregando() ? 'Confirmando...' : 'Simular pagamento no app do banco' }}</button>
          }
        }
      </div>
    </div>
  `,
})
export class CheckoutPagamento implements OnInit {
  total = input.required<number>();
  venda = input.required<unknown>();
  abaInicial = input<Aba>('credito');
  concluida = output<Venda>();
  cancelar = output<void>();

  private api = inject(ApiService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder).nonNullable;
  protected aba = signal<Aba>('credito');
  protected carregando = signal(false);
  protected recusa = signal<string | null>(null);
  protected tentou = signal(false);
  protected pix = signal<Pagamento | null>(null);
  protected parcelas = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  protected form = this.fb.group({
    numero: ['', [Validators.required, (c: AbstractControl) => { const n = String(c.value).replace(/\D/g, ''); return n.length >= 13 && n.length <= 19 ? null : { numero: true }; }]],
    nome: [''],
    validade: ['', [Validators.required, Validators.pattern(/^(0[1-9]|1[0-2])\/\d{2}$/)]],
    cvv: ['', [Validators.required, Validators.pattern(/^\d{3,4}$/)]],
    parcelas: [1],
  });

  /** QR Code ilustrativo: desenho gerado a partir do código Pix (não é um QR real). */
  protected celulas = computed(() => {
    const n = 25;
    let s = 2166136261;
    for (const ch of this.pix()?.codigoPixCopiaECola ?? '') s = Math.imul(s ^ ch.charCodeAt(0), 16777619) >>> 0;
    const canto = (x: number, y: number) => (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
    const marca = (x: number, y: number) => {
      for (const [ox, oy] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
        const dx = x - ox, dy = y - oy;
        if (dx >= 0 && dx < 7 && dy >= 0 && dy < 7) return dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4);
      }
      return false;
    };
    const out: number[] = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      s = (Math.imul(s ^ (s >>> 15), 2246822519) + 374761393) >>> 0;
      if (canto(x, y) ? marca(x, y) : ((s >>> 7) & 1) === 0) out.push(y * n + x);
    }
    return out;
  });

  ngOnInit() { this.aba.set(this.abaInicial()); }

  protected trocar(a: Aba) { if (!this.carregando()) { this.aba.set(a); this.recusa.set(null); } }

  protected mascara(e: Event, campo: 'numero' | 'validade' | 'cvv') {
    const el = e.target as HTMLInputElement;
    let d = el.value.replace(/\D/g, '');
    if (campo === 'numero') d = d.slice(0, 19).replace(/(.{4})/g, '$1 ').trim();
    else if (campo === 'validade') { d = d.slice(0, 4); if (d.length > 2) d = d.slice(0, 2) + '/' + d.slice(2); }
    else d = d.slice(0, 4);
    el.value = d;
    this.recusa.set(null); // some o aviso da tentativa anterior ao editar o cartão
    this.form.controls[campo].setValue(d);
  }

  protected pagarCartao() {
    this.tentou.set(true);
    if (this.form.invalid) return;
    const f = this.form.getRawValue();
    this.carregando.set(true); this.recusa.set(null);
    this.api.pagarCartao({
      metodo: this.aba() === 'credito' ? 'Credito' : 'Debito', numero: f.numero.replace(/\D/g, ''), validade: f.validade, cvv: f.cvv,
      nome: f.nome, parcelas: this.aba() === 'credito' ? +f.parcelas : 1, venda: this.venda(),
    }).subscribe({ next: (p) => this.tratar(p), error: (e) => this.falhar(e) });
  }

  protected gerarPix() {
    this.carregando.set(true); this.recusa.set(null);
    this.api.gerarPix(this.venda()).subscribe({ next: (p) => { this.carregando.set(false); this.pix.set(p); }, error: (e) => this.falhar(e) });
  }

  protected confirmarPix() {
    const p = this.pix();
    if (!p) return;
    this.carregando.set(true); this.recusa.set(null);
    this.api.confirmarPix(p.transacaoId).subscribe({ next: (r) => this.tratar(r), error: (e) => this.falhar(e) });
  }

  protected copiar() {
    const c = this.pix()?.codigoPixCopiaECola;
    if (c) navigator.clipboard?.writeText(c).then(() => this.toast.ok('Código Pix copiado.'));
  }

  private tratar(p: Pagamento) {
    this.carregando.set(false);
    if (p.status === 'Aprovado' && p.venda) { this.toast.ok('Pagamento aprovado!'); this.concluida.emit(p.venda); }
    else this.recusa.set(p.mensagem ?? 'Pagamento não aprovado.');
  }

  private falhar(e: unknown) { this.carregando.set(false); this.toast.erro(mensagemErro(e)); }
}
