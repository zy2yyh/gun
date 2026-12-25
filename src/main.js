import './styles/main.css';
import { GameEngine } from './game/gameEngine.js';
import { HudManager } from './ui/hud.js';
import { WebGL2UnavailableError } from './render/renderer.js';
import { t } from './i18n/i18n.js';

function bootstrap() {
  const canvasContainer = document.getElementById('canvas-container');
  const uiRoot = document.getElementById('ui-root');
  if (!canvasContainer || !uiRoot) return;

  try {
    const engine = new GameEngine(canvasContainer, uiRoot);
    window.__GUN_GAME__ = engine;
  } catch (err) {
    if (err instanceof WebGL2UnavailableError || err?.name === 'WebGL2UnavailableError') {
      HudManager.showWebGL2Error(uiRoot, err.message);
    } else {
      HudManager.showWebGL2Error(
        uiRoot,
        t('err.initPrefix', { msg: err?.message || String(err) })
      );
      console.error(err);
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
