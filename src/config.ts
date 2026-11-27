/** Constantes de produto. Não são texto de interface: não vão no dicionário. */

/** Endereço oficial da ficha pública na Google Play Store (sempre HTTPS, nunca market://). */
export const PLAY_STORE_LISTING_URL = 'https://play.google.com/store/apps/details?id=app.dimensionriders';

/** Link da ficha pública na Play Store. Vazio: botão Android em breve; preenchido (PLAY_STORE_LISTING_URL): selo oficial com link e redirect em /jogar e /play. */
export const PLAY_STORE_URL = PLAY_STORE_LISTING_URL;

/** Vazio até existir APK público. Releases do repositório privado não abrem para visitantes. */
export const APK_URL = '';

/** Versão exibida na página Baixar. Atualizar a cada release do jogo. */
export const APP_VERSION = '1.0.0';

export const CONTACT_EMAIL = 'support@dimensionriders.app';

/**
 * ID do fluxo Web do GA4 (G-XXXXXXXXXX), na mesma propriedade do app (#450). Vazio: o site não carrega o Google
 * Analytics. Preenchido: conta visitas e o clique na Play, com aviso de cookies só na Europa (ver `src/metrics.ts`).
 */
export const GA_MEASUREMENT_ID = 'G-W6494Y4XPH';

/** Página de exclusão de conta e dados, no Firebase Hosting (a URL cadastrada no Play Console, #794). /excluir-conta e /delete-account aqui só redirecionam (#1394). */
export const DELETION_PAGE_URL = 'https://dimension-riders.web.app/excluir-conta';
