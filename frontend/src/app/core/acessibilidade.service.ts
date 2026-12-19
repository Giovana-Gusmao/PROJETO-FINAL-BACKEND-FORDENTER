import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { ToastService } from './toast.service';

export type Tema = 'claro' | 'escuro';

const ESCALAS = [1, 1.125, 1.25, 1.5];
const CH_TEMA = 'gusmao.tema';
const CH_FONTE = 'gusmao.fonte';
const CH_AVISO = 'gusmao.aviso';

function ler(chave: string): string | null {
  try { return localStorage.getItem(chave); } catch { return null; }
}
function gravar(chave: string, valor: string) {
  try { localStorage.setItem(chave, valor); } catch { /* armazenamento indisponível */ }
}

/** Reconhecimento de voz: só existe em alguns navegadores (Chrome e Edge). */
function classeReconhecimento(): any {
  const w = window as any;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Quebra o texto em frases curtas: o Chrome corta falas muito longas. */
function dividirTexto(texto: string, max = 200): string[] {
  const frases = texto.match(/[^.!?;:]+[.!?;:]?/g) ?? [texto];
  const partes: string[] = [];
  let atual = '';
  for (const f of frases.map((x) => x.trim()).filter(Boolean)) {
    if ((atual + ' ' + f).length > max && atual) { partes.push(atual); atual = f; }
    else atual = atual ? atual + ' ' + f : f;
  }
  if (atual) partes.push(atual);
  return partes;
}

@Injectable({ providedIn: 'root' })
export class AcessibilidadeService {
  private toast = inject(ToastService);

  readonly tema = signal<Tema>(
    (ler(CH_TEMA) as Tema | null) ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro'),
  );
  readonly escala = signal<number>(ESCALAS.includes(Number(ler(CH_FONTE))) ? Number(ler(CH_FONTE)) : 1);
  readonly avisoSonoro = signal<boolean>(ler(CH_AVISO) === '1');
  readonly lendo = signal(false);
  readonly ouvindo = signal(false);

  readonly percentual = computed(() => Math.round(this.escala() * 100));
  readonly podeDiminuir = computed(() => this.escala() > ESCALAS[0]);
  readonly podeAumentar = computed(() => this.escala() < ESCALAS[ESCALAS.length - 1]);

  readonly temFala = typeof window !== 'undefined' && 'speechSynthesis' in window;
  readonly temDitado = typeof window !== 'undefined' && classeReconhecimento() !== null;

  private reconhecimento: any = null;

  constructor() {
    effect(() => {
      document.documentElement.dataset['tema'] = this.tema();
      gravar(CH_TEMA, this.tema());
    });
    effect(() => {
      document.documentElement.style.setProperty('--escala', String(this.escala()));
      gravar(CH_FONTE, String(this.escala()));
    });
    effect(() => gravar(CH_AVISO, this.avisoSonoro() ? '1' : '0'));
  }

  alternarTema() { this.tema.update((t) => (t === 'escuro' ? 'claro' : 'escuro')); }

  maisFonte() {
    const i = ESCALAS.indexOf(this.escala());
    if (i < ESCALAS.length - 1) this.escala.set(ESCALAS[i + 1]);
  }
  menosFonte() {
    const i = ESCALAS.indexOf(this.escala());
    if (i > 0) this.escala.set(ESCALAS[i - 1]);
  }

  alternarAvisoSonoro() {
    this.avisoSonoro.update((v) => !v);
    if (this.avisoSonoro()) this.falar('Aviso sonoro ativado.');
  }

  // ---------- Voz do sistema (texto para áudio) ----------

  /** Lê em voz alta o texto selecionado ou, se não houver seleção, o conteúdo principal da página. */
  alternarLeitura() {
    if (!this.temFala) { this.toast.erro('Seu navegador não suporta leitura em voz alta.'); return; }
    if (this.lendo()) { this.parar(); return; }
    const selecao = window.getSelection()?.toString().trim();
    const principal = document.querySelector('main');
    const texto = selecao || (principal?.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (!texto) { this.toast.erro('Não encontrei texto para ler nesta página.'); return; }
    this.falar(texto.slice(0, 3000));
  }

  falar(texto: string) {
    if (!this.temFala || !texto.trim()) return;
    window.speechSynthesis.cancel();
    const vozes = window.speechSynthesis.getVoices();
    const pontuar = (v: SpeechSynthesisVoice) => (v.lang.toLowerCase() === 'pt-br' ? 10 : 0) + (/natural|neural/i.test(v.name) ? 20 : 0) + (/online|google/i.test(v.name) ? 8 : 0) + (/francisca|antonio|thalita|maria|luciana/i.test(v.name) ? 2 : 0);
    const voz = vozes.filter((v) => v.lang.toLowerCase().startsWith('pt')).sort((a, b) => pontuar(b) - pontuar(a))[0];
    const partes = dividirTexto(texto);
    this.lendo.set(true);
    partes.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p);
      u.lang = 'pt-BR';
      if (voz) u.voice = voz;
      u.rate = 0.95;
      u.pitch = 1;
      if (i === partes.length - 1) {
        u.onend = () => this.lendo.set(false);
        u.onerror = () => this.lendo.set(false);
      }
      window.speechSynthesis.speak(u);
    });
  }

  parar() {
    if (this.temFala) window.speechSynthesis.cancel();
    this.lendo.set(false);
  }

  /** Avisa por voz (se o aviso sonoro estiver ligado), por exemplo quando surge um alerta de estoque. */
  anunciar(texto: string) {
    if (this.avisoSonoro()) this.falar(texto);
  }

  // ---------- Entrada por voz (áudio para texto) ----------

  ditar(aoReceber: (texto: string) => void) {
    const Classe = classeReconhecimento();
    if (!Classe) { this.toast.erro('Seu navegador não suporta entrada por voz. Use o Chrome ou o Edge.'); return; }
    if (this.ouvindo()) { this.reconhecimento?.stop(); return; }

    const r = new Classe();
    r.lang = 'pt-BR';
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (e: any) => {
      const texto = String(e.results?.[0]?.[0]?.transcript ?? '').trim().replace(/[.,!?]+$/, '');
      if (texto) aoReceber(texto);
    };
    r.onerror = (e: any) => {
      this.ouvindo.set(false);
      const msg = e.error === 'not-allowed' || e.error === 'service-not-allowed'
        ? 'Permita o uso do microfone no navegador para falar.'
        : e.error === 'no-speech' ? 'Não ouvi nada. Tente de novo.'
        : e.error === 'network' ? 'A entrada por voz precisa de internet.'
        : 'Não foi possível usar a entrada por voz.';
      this.toast.erro(msg);
    };
    r.onend = () => this.ouvindo.set(false);
    this.reconhecimento = r;
    try { r.start(); this.ouvindo.set(true); } catch { this.ouvindo.set(false); }
  }
}
