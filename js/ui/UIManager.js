import { GAME_STATES } from "../config.js";
import { HUD } from "./HUD.js";
import { Menu } from "./Menu.js";

export class UIManager {
  constructor(callbacks) {
    this.hud = new HUD();
    this.menu = new Menu(callbacks);
  }

  renderState(snapshot) {
    switch (snapshot.status) {
      case GAME_STATES.MENU:
        this.hud.setVisible(false);
        this.menu.showMenu();
        break;
      case GAME_STATES.PLAYING:
        this.hud.setVisible(true);
        this.menu.hideAll();
        break;
      case GAME_STATES.PAUSED:
        this.hud.setVisible(true);
        this.menu.showPause();
        break;
      case GAME_STATES.FINISHED:
        this.hud.setVisible(false);
        this.menu.showResults(snapshot);
        break;
      case GAME_STATES.GAME_OVER:
        this.hud.setVisible(false);
        this.menu.showGameOver(snapshot);
        break;
      default:
        break;
    }
  }

  updateHUD(data) {
    this.hud.update(data);
  }

  setMuted(muted) {
    this.hud.setMuted(muted);
    this.menu.setMuted(muted);
  }
}
