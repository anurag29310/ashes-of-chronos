export interface ActionTriggerState {
  moveX: number;
  moveZ: number;
  aimAngle: number | null;
  slashPressed: boolean;
  dashPressed: boolean;
  parryPressed: boolean;
  ultimatePressed: boolean;
  pausePressed: boolean;
  isTouchActive: boolean;
}

export class InputManager {
  private keys = new Set<string>();
  private slashQueued = false;
  private dashQueued = false;
  private parryQueued = false;
  private ultimateQueued = false;
  private pauseQueued = false;

  // Touch Virtual Joystick state
  private joyPointerId: number | null = null;
  private joyOriginX = 0;
  private joyOriginY = 0;
  private joyVecX = 0;
  private joyVecY = 0;
  private maxJoyRadius = 54;

  public isTouchCapable = false;
  private mouseNormX = 0;
  private mouseNormY = 0;
  private useMouseAim = false;

  // Visual DOM hooks for virtual joystick feedback
  private joyBaseEl: HTMLElement | null = null;
  private joyStickEl: HTMLElement | null = null;
  private joyZoneEl: HTMLElement | null = null;

  constructor() {
    this.isTouchCapable =
      'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches;

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('contextmenu', (e) => {
      if ((e.target as HTMLElement)?.closest('#game-canvas, .touch-controls-layer')) {
        e.preventDefault();
      }
    });
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mousemove', this.onMouseMove);
  }

  public bindTouchElements(
    zoneEl: HTMLElement | null,
    baseEl: HTMLElement | null,
    stickEl: HTMLElement | null,
    buttons: {
      slash?: HTMLElement | null;
      dash?: HTMLElement | null;
      parry?: HTMLElement | null;
      ultimate?: HTMLElement | null;
    }
  ): void {
    this.joyZoneEl = zoneEl;
    this.joyBaseEl = baseEl;
    this.joyStickEl = stickEl;

    if (zoneEl) {
      zoneEl.addEventListener('pointerdown', this.onJoyDown);
      window.addEventListener('pointermove', this.onJoyMove);
      window.addEventListener('pointerup', this.onJoyUp);
      window.addEventListener('pointercancel', this.onJoyUp);
    }

    const bindActionBtn = (el: HTMLElement | null | undefined, trigger: () => void) => {
      if (!el) return;
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.isTouchCapable = true;
        this.useMouseAim = false;
        el.classList.add('pressed');
        trigger();
      });
      const release = () => el.classList.remove('pressed');
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
      el.addEventListener('pointerleave', release);
    };

    bindActionBtn(buttons.slash, () => {
      this.slashQueued = true;
    });
    bindActionBtn(buttons.dash, () => {
      this.dashQueued = true;
    });
    bindActionBtn(buttons.parry, () => {
      this.parryQueued = true;
    });
    bindActionBtn(buttons.ultimate, () => {
      this.ultimateQueued = true;
    });
  }

  private onJoyDown = (e: PointerEvent): void => {
    if (this.joyPointerId !== null) return;
    e.preventDefault();
    this.isTouchCapable = true;
    this.useMouseAim = false;
    this.joyPointerId = e.pointerId;
    this.joyOriginX = e.clientX;
    this.joyOriginY = e.clientY;
    this.joyVecX = 0;
    this.joyVecY = 0;

    if (this.joyBaseEl && this.joyStickEl && this.joyZoneEl) {
      const rect = this.joyZoneEl.getBoundingClientRect();
      this.joyBaseEl.style.left = `${e.clientX - rect.left}px`;
      this.joyBaseEl.style.top = `${e.clientY - rect.top}px`;
      this.joyBaseEl.classList.add('active');
      this.joyStickEl.style.transform = `translate(-50%, -50%)`;
    }
  };

  private onJoyMove = (e: PointerEvent): void => {
    if (e.pointerId !== this.joyPointerId) return;
    const dx = e.clientX - this.joyOriginX;
    const dy = e.clientY - this.joyOriginY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, this.maxJoyRadius);
    const angle = Math.atan2(dy, dx);
    const cx = dist > 2 ? Math.cos(angle) * clamped : 0;
    const cy = dist > 2 ? Math.sin(angle) * clamped : 0;

    this.joyVecX = cx / this.maxJoyRadius;
    this.joyVecY = cy / this.maxJoyRadius;

    if (this.joyStickEl) {
      this.joyStickEl.style.transform = `translate(calc(-50% + ${cx}px), calc(-50% + ${cy}px))`;
    }
  };

  private onJoyUp = (e: PointerEvent): void => {
    if (e.pointerId !== this.joyPointerId) return;
    this.joyPointerId = null;
    this.joyVecX = 0;
    this.joyVecY = 0;
    if (this.joyBaseEl && this.joyStickEl) {
      this.joyBaseEl.classList.remove('active');
      this.joyBaseEl.style.left = '';
      this.joyBaseEl.style.top = '';
      this.joyStickEl.style.transform = 'translate(-50%, -50%)';
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }
    if (!e.repeat) {
      if (code === 'KeyJ' || code === 'KeyZ') this.slashQueued = true;
      if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') this.dashQueued = true;
      if (code === 'KeyK' || code === 'KeyX') this.parryQueued = true;
      if (code === 'KeyQ' || code === 'KeyL' || code === 'KeyE') this.ultimateQueued = true;
      if (code === 'Escape' || code === 'KeyP') this.pauseQueued = true;
    }
    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onBlur = (): void => {
    this.keys.clear();
    this.joyPointerId = null;
    this.joyVecX = 0;
    this.joyVecY = 0;
  };

  private onMouseMove = (e: MouseEvent): void => {
    this.mouseNormX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    this.mouseNormY = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
  };

  private onMouseDown = (e: MouseEvent): void => {
    const target = e.target as HTMLElement | null;
    if (!target) return;
    // Only trigger combat clicks when clicking on the canvas or combat HUD backdrop (not buttons/modals)
    if (target.closest('button, .modal-card, .vn-panel, .touch-controls-layer, input')) {
      return;
    }
    this.useMouseAim = true;
    this.mouseNormX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    this.mouseNormY = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;

    if (e.button === 0) {
      this.slashQueued = true;
    } else if (e.button === 2) {
      this.parryQueued = true;
    }
  };

  public poll(): ActionTriggerState {
    let kx = 0;
    let kz = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) kz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kz += 1;

    if (kx !== 0 || kz !== 0) {
      const len = Math.hypot(kx, kz);
      kx /= len;
      kz /= len;
    }

    const moveX = Math.abs(this.joyVecX) > 0.05 || Math.abs(this.joyVecY) > 0.05 ? this.joyVecX : kx;
    const moveZ = Math.abs(this.joyVecX) > 0.05 || Math.abs(this.joyVecY) > 0.05 ? this.joyVecY : kz;

    let aimAngle: number | null = null;
    if (this.useMouseAim && !this.isTouchCapable) {
      aimAngle = Math.atan2(this.mouseNormX, this.mouseNormY);
    }

    const snapshot: ActionTriggerState = {
      moveX,
      moveZ,
      aimAngle,
      slashPressed: this.slashQueued,
      dashPressed: this.dashQueued,
      parryPressed: this.parryQueued,
      ultimatePressed: this.ultimateQueued,
      pausePressed: this.pauseQueued,
      isTouchActive: this.isTouchCapable,
    };

    this.slashQueued = false;
    this.dashQueued = false;
    this.parryQueued = false;
    this.ultimateQueued = false;
    this.pauseQueued = false;

    return snapshot;
  }

  public triggerExternalAction(action: 'slash' | 'dash' | 'parry' | 'ultimate' | 'pause'): void {
    if (action === 'slash') this.slashQueued = true;
    if (action === 'dash') this.dashQueued = true;
    if (action === 'parry') this.parryQueued = true;
    if (action === 'ultimate') this.ultimateQueued = true;
    if (action === 'pause') this.pauseQueued = true;
  }
}
