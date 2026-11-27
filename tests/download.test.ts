import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { APK_URL, APP_VERSION, PLAY_STORE_URL } from '../src/config';
import en from '../src/i18n/en.json';
import pt from '../src/i18n/pt.json';
import { PLAY_REFERRER_DEFAULT, PLAY_REFERRER_QR, playStoreHref } from '../src/metrics';
import { QR_QUIET_ZONE, qrSvg } from '../src/qr';
import { DIST, read } from './helpers';

describe('página Baixar', () => {
  it('existe nos dois idiomas', () => {
    expect(existsSync(`${DIST}/en/download/index.html`)).toBe(true);
    expect(existsSync(`${DIST}/pt/baixar/index.html`)).toBe(true);
  });

  it('oferece APK e instruções somente quando houver download público', () => {
    const html = read('/en/download/index.html');
    if (APK_URL !== '') {
      expect(html).toContain(`href="${APK_URL}"`);
      expect(html).toContain(`Version ${APP_VERSION}`);
      for (const fact of en.download.facts.split(' · ')) expect(html).toContain(`<span>${fact}</span>`);
      expect(html).toContain(en.download.step1);
      expect(html).toContain(en.download.step3);
    } else {
      expect(html).not.toContain(en.buttons.apk);
      expect(html).not.toContain(en.download.apkTitle);
      expect(html).not.toContain(en.download.step1);
      if (PLAY_STORE_URL === '') expect(html).toContain(en.download.unavailable);
    }
  });

  it('fala da loja de acordo com a constante', () => {
    const html = read('/pt/baixar/index.html');
    if (PLAY_STORE_URL === '') {
      expect(html).toContain(pt.download.storeSoon);
      expect(html).toContain(pt.download.soon);
      expect(html).toMatch(/<button[^>]*class="store-disabled"[^>]*disabled/);
      expect(html).not.toContain(pt.buttons.playStore);
    } else {
      expect(html).toContain(pt.download.storeReady);
      expect(html).toContain(`href="${playStoreHref(PLAY_STORE_URL).replaceAll('&', '&amp;')}"`);
      expect(html).toContain(`alt="${pt.buttons.playStore}"`);
      expect(html).not.toContain('class="store-disabled"');
    }
  });

  /** Trecho do cartão da loja, do painel até o fim da coluna de texto. */
  const panelOf = (html: string) => html.slice(html.indexOf('class="download-panel"'), html.indexOf('class="download-features"'));

  it('o cartão da loja não repete "Google Play" como título e traz a linha compacta', () => {
    for (const [path, dict] of [['/en/download/index.html', en], ['/pt/baixar/index.html', pt]] as const) {
      const panel = panelOf(read(path));
      expect(panel).not.toMatch(/<h[1-6]/);
      expect(panel).not.toContain('class="ribbon"');
      expect(panel).not.toContain('Android 8 o');
      const facts = dict.download.facts.split(' · ');
      expect(facts).toHaveLength(3);
      expect(panel).toContain(`<p class="download-facts">${facts.map((f) => `<span>${f}</span>`).join(' · ')}</p>`);
      if (PLAY_STORE_URL !== '') {
        // O selo oficial é o primeiro elemento do cartão, sem texto antes dele.
        expect(panel.indexOf('class="play-badge')).toBeLessThan(panel.indexOf('download-facts'));
        // Parte visível do selo com ~280 px nos dois idiomas (o PNG inglês tem margem transparente de 41/646 por lado).
        const width = path.startsWith('/en/') ? 320 : 280;
        expect(panel).toMatch(new RegExp(`class="play-badge play-badge-${path.startsWith('/en/') ? 'en' : 'pt'}"[^>]*>\\s*<img[^>]*width="${width}"`));
      }
    }
  });

  it('mostra o recurso gráfico inteiro, na proporção 1024×500', () => {
    const html = read('/en/download/index.html');
    const img = html.match(new RegExp(`<img[^>]*alt="${en.download.artAlt}"[^>]*>`))?.[0] ?? '';
    const width = Number(img.match(/width="(\d+)"/)?.[1]);
    const height = Number(img.match(/height="(\d+)"/)?.[1]);
    expect(width / height).toBeCloseTo(1024 / 500, 2);
    const css = builtCss();
    expect(css).not.toMatch(/\.download-art>img\{[^}]*(object-fit|aspect-ratio)/);
  });

  describe('QR code para o celular', () => {
    it('leva à ficha com o referrer do site e utm_medium=qr', () => {
      const href = playStoreHref(PLAY_STORE_URL || 'https://play.google.com/store/apps/details?id=app.dimensionriders', PLAY_REFERRER_QR);
      const url = new URL(href);
      expect(url.origin + url.pathname).toBe('https://play.google.com/store/apps/details');
      expect(url.searchParams.get('id')).toBe('app.dimensionriders');
      expect(Object.fromEntries(new URLSearchParams(url.searchParams.get('referrer')!))).toEqual({ ...PLAY_REFERRER_DEFAULT, utm_medium: 'qr' });
    });

    it('sai no HTML como SVG estático do build, com legenda e texto alternativo nos dois idiomas', () => {
      for (const [path, dict] of [['/en/download/index.html', en], ['/pt/baixar/index.html', pt]] as const) {
        const html = read(path);
        if (PLAY_STORE_URL === '') { expect(html).not.toContain('download-qr'); continue; }
        const figure = html.slice(html.indexOf('<figure class="download-qr"'), html.indexOf('</figure>') + 9);
        const href = playStoreHref(PLAY_STORE_URL, PLAY_REFERRER_QR);
        expect(figure).toContain(`data-qr-href="${href.replaceAll('&', '&amp;')}"`);
        // O desenho é exatamente a codificação desse link (sem serviço externo nem script no cliente).
        const qr = qrSvg(href);
        expect(figure).toContain(`viewBox="0 0 ${qr.size} ${qr.size}"`);
        expect(figure).toContain(`d="${qr.path}"`);
        expect(figure).toContain(`role="img" aria-label="${dict.download.qrAlt}"`);
        expect(figure).toContain(`<figcaption>${dict.download.qrCaption}</figcaption>`);
        expect(figure).not.toMatch(/<script|<img|https?:\/\/(?!play\.google\.com|www\.w3\.org)/);
        // O QR não é link: o script de métricas não reescreve o referrer dele.
        expect(figure).not.toContain('data-play-link');
      }
    });

    it('fica oculto no celular e em tela de toque', () => {
      const css = builtCss();
      // O minificador pode escrever (max-width:850px) como (width<=850px).
      expect(css).toMatch(/@media \((max-width:|width<=)850px\)\{[^@]*\.download-qr\{display:none\}/);
      expect(css).toMatch(/@media \(hover:none\) and \(pointer:coarse\)\{\.download-qr\{display:none\}/);
    });

    it('desce para baixo do selo quando o cartão é estreito, sem passar por cima do oculto no celular', () => {
      const css = builtCss();
      // Entre ~851 e ~1160 px o cartão tem menos de 470 px: o QR vira uma linha própria e o selo mantém o tamanho.
      const container = css.match(/@container \((max-width:|width<=)470px\)\{(.*?\})\}/)?.[2] ?? '';
      expect(container).toMatch(/\.download-qr\{[^}]*flex-basis:100%/);
      expect(css).toMatch(/\.download-panel\{[^}]*container-type:inline-size/);
      // A regra do cartão estreito vem antes das que escondem o QR no celular, que precisam vencer.
      expect(css.indexOf('@container')).toBeLessThan(css.indexOf('.download-qr{display:none}'));
    });

    it('tem a margem branca de 4 módulos e só desenha dentro dela', () => {
      const qr = qrSvg('https://example.com/');
      expect(QR_QUIET_ZONE).toBe(4);
      const cells = [...qr.path.matchAll(/M(\d+) (\d+)h(\d+)/g)].map((m) => m.slice(1).map(Number));
      expect(cells.length).toBeGreaterThan(0);
      for (const [x, y, w] of cells) {
        expect(x).toBeGreaterThanOrEqual(QR_QUIET_ZONE);
        expect(y).toBeGreaterThanOrEqual(QR_QUIET_ZONE);
        expect(x + w).toBeLessThanOrEqual(qr.size - QR_QUIET_ZONE);
        expect(y + 1).toBeLessThanOrEqual(qr.size - QR_QUIET_ZONE);
      }
      // Os três padrões de posição (7×7) começam nos cantos internos da margem.
      expect(qr.path.startsWith(`M${QR_QUIET_ZONE} ${QR_QUIET_ZONE}h7`)).toBe(true);
    });
  });
});

/** CSS gerado no build (a folha global da Base). */
function builtCss(): string {
  return readdirSync(`${DIST}/_astro`).filter((f) => f.endsWith('.css')).map((f) => read(`/_astro/${f}`)).join('\n');
}
