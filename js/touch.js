'use strict';

class TouchController {
  constructor(app) {
    this.app = app;
    this.ui = app.ui;
    this.points = new Map();
    this.selectionMode = false;
    this.placementReady = false;
    const canvas = app.canvas;
    canvas.addEventListener('pointerdown', e => this.down(e));
    canvas.addEventListener('pointermove', e => this.move(e));
    canvas.addEventListener('pointerup', e => this.up(e));
    canvas.addEventListener('pointercancel', e => this.cancel(e));
    window.addEventListener('blur', () => this.resetGesture());

    const minimap = this.ui.$('minimap');
    const navigate = e => {
      const g = app.game;
      if (!g) return;
      const rect = minimap.getBoundingClientRect();
      const x = clamp((e.clientX - rect.left) / rect.width, 0, 1) * g.W * TS;
      const y = clamp((e.clientY - rect.top) / rect.height, 0, 1) * g.H * TS;
      app.renderer.centerOn(x, y);
    };
    minimap.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch' || !app.game) return;
      e.preventDefault();
      app.setTouchMode(true);
      minimap.setPointerCapture(e.pointerId);
      navigate(e);
    });
    minimap.addEventListener('pointermove', e => {
      if (e.pointerType !== 'touch' || !minimap.hasPointerCapture(e.pointerId)) return;
      e.preventDefault();
      navigate(e);
    });

    this.ui.$('touch-select').onclick = () => {
      this.selectionMode = !this.selectionMode;
      this.refresh();
      this.ui.hint(this.selectionMode ? 'Mehrfachauswahl: Einheiten antippen oder Auswahlrahmen ziehen.' : null);
    };
    this.ui.$('touch-clear').onclick = () => {
      this.ui.setSel([]);
      this.refresh();
    };
    this.ui.$('touch-map').onclick = () => {
      this.ui.$('leftpanel').classList.toggle('mobile-closed');
      this.refresh();
    };
    this.ui.$('touch-status').onclick = () => {
      this.ui.$('rightpanel').classList.toggle('mobile-open');
      this.refresh();
    };
    this.ui.$('touch-confirm').onclick = () => {
      if (!this.placementReady || !this.ui.placing) return;
      this.ui.tryPlace(false);
      this.refresh();
    };
    this.ui.$('touch-cancel').onclick = () => {
      this.ui.cancelModes();
      this.placementReady = false;
      this.refresh();
    };
  }

  resetGesture() {
    this.points.clear();
    this.mode = null;
    this.ui.drag = null;
  }

  reset() {
    this.resetGesture();
    this.selectionMode = false;
    this.placementReady = false;
    this.ui.$('leftpanel').classList.remove('mobile-closed');
    this.ui.$('rightpanel').classList.remove('mobile-open');
    this.refresh();
  }

  refresh() {
    this.ui.$('touchbar').classList.toggle('mode-active', !!this.ui.placing || !!this.ui.cmd);
    this.ui.$('touch-select').setAttribute('aria-pressed', String(this.selectionMode));
    this.ui.$('touch-clear').classList.toggle('hidden', !this.ui.sel.length);
    this.ui.$('touch-map').setAttribute('aria-pressed', String(!this.ui.$('leftpanel').classList.contains('mobile-closed')));
    this.ui.$('touch-status').setAttribute('aria-pressed', String(this.ui.$('rightpanel').classList.contains('mobile-open')));
    const confirm = this.ui.$('touch-confirm');
    confirm.classList.toggle('hidden', !this.ui.placing);
    confirm.disabled = !this.placementReady;
    this.ui.$('touch-cancel').classList.toggle('hidden', !this.ui.placing && !this.ui.cmd);
  }

  down(e) {
    if (e.pointerType !== 'touch') return;
    this.app.setTouchMode(true);
    if (!this.app.game || this.app.paused || this.app.game.over) return;
    e.preventDefault();
    this.app.audio.init();
    this.app.canvas.setPointerCapture(e.pointerId);
    this.points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.points.size === 1) {
      this.mode = 'pending';
      this.start = { x: e.clientX, y: e.clientY };
      this.last = this.start;
    } else if (this.points.size === 2) {
      this.ui.drag = null;
      this.mode = 'pinch';
      this.pinch = this.pinchState();
    } else {
      this.ui.drag = null;
      this.mode = 'blocked';
    }
  }

  pinchState() {
    const [a, b] = Array.from(this.points.values());
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) };
  }

  move(e) {
    if (e.pointerType !== 'touch' || !this.points.has(e.pointerId)) return;
    e.preventDefault();
    if (!this.app.game || this.app.paused || this.app.game.over) { this.resetGesture(); return; }
    const point = { x: e.clientX, y: e.clientY };
    this.points.set(e.pointerId, point);
    const r = this.app.renderer;
    if (this.mode === 'pinch' && this.points.size === 2) {
      const next = this.pinchState(), previous = this.pinch;
      if (previous.distance > 0 && next.distance > 0) {
        const anchor = r.toWorld(previous.x, previous.y);
        const factor = Math.pow(next.distance / previous.distance, this.app.settings.zoomSpeed);
        r.cam.zoom = clamp(r.cam.zoom * factor, 0.45, 1.8);
        r.cam.x = anchor.x - next.x / r.cam.zoom;
        r.cam.y = anchor.y - next.y / r.cam.zoom;
        r.clampCam();
        if (this.ui.placing) { this.placementReady = false; this.ui.updatePlacing(); this.refresh(); }
      }
      this.pinch = next;
      return;
    }
    if (this.mode === 'pending' && Math.hypot(point.x - this.start.x, point.y - this.start.y) > 10 / this.app.settings.touchSensitivity) {
      this.mode = this.selectionMode && !this.ui.placing && !this.ui.cmd ? 'select' : 'pan';
      if (this.mode === 'select') {
        this.ui.drag = { sx: this.start.x, sy: this.start.y, cx: point.x, cy: point.y, shift: true, ctrl: false };
      }
    }
    if (this.mode === 'select') {
      this.ui.drag.cx = point.x; this.ui.drag.cy = point.y;
    } else if (this.mode === 'pan') {
      r.cam.x -= (point.x - this.last.x) / r.cam.zoom * this.app.settings.cameraSpeed;
      r.cam.y -= (point.y - this.last.y) / r.cam.zoom * this.app.settings.cameraSpeed;
      r.clampCam();
      if (this.ui.placing) { this.placementReady = false; this.ui.updatePlacing(); this.refresh(); }
    }
    this.last = point;
  }

  up(e) {
    if (e.pointerType !== 'touch' || !this.points.has(e.pointerId)) return;
    e.preventDefault();
    this.points.delete(e.pointerId);
    if (this.mode === 'pinch' || this.mode === 'blocked') {
      this.mode = this.points.size ? 'blocked' : null;
      return;
    }
    if (!this.app.game || this.app.paused || this.app.game.over) { this.resetGesture(); return; }
    if (this.mode === 'select' && this.ui.drag) {
      this.ui.drag.cx = e.clientX; this.ui.drag.cy = e.clientY;
      this.ui.onMouseUp({ button: 0 });
    } else if (this.mode === 'pending') {
      this.tap(e.clientX, e.clientY);
    }
    this.mode = null;
  }

  cancel(e) {
    if (e.pointerType !== 'touch' || !this.points.has(e.pointerId)) return;
    e.preventDefault();
    this.resetGesture();
  }

  tap(x, y) {
    const ui = this.ui, app = this.app, r = app.renderer;
    ui.mouse.x = x; ui.mouse.y = y; ui.mouse.in = false;
    if (ui.placing) {
      ui.updatePlacing();
      this.placementReady = true;
      ui.hint(ui.placing.ok ? 'Bauplatz gewählt. Mit „Bau bestätigen“ bauen.' : ui.placing.reason);
    } else if (ui.cmd === 'attackmove' || ui.cmd === 'move') {
      ui.onMouseDown({ button: 0, clientX: x, clientY: y, shiftKey: false });
    } else if (this.selectionMode && !ui.sel.some(e => e.owner === 0 && e.kind === 'building')) {
      const w = r.toWorld(x, y), hit = ui.pickTouch(w.x, w.y);
      if (hit && hit.owner === 0 && hit.kind === 'unit') {
        const selected = ui.ownUnits();
        const index = selected.indexOf(hit);
        if (index >= 0) selected.splice(index, 1); else selected.push(hit);
        ui.setSel(selected);
      } else if (hit && hit.owner === 0) ui.setSel([hit]);
      app.audio.play('ui_click');
    } else {
      const w = r.toWorld(x, y), hit = ui.pickTouch(w.x, w.y), own = ui.ownUnits();
      const boarding = hit && hit.type === 'apc' && hit.owner === 0 && own.some(u => u.cls === 'inf');
      if (hit && hit.owner === 0 && !boarding) {
        ui.setSel([hit]);
        app.audio.play('ui_click');
      } else if (ui.sel.some(e => e.owner === 0)) {
        ui.rightClick(w.x, w.y, hit);
      } else {
        ui.setSel(hit ? [hit] : []);
        app.audio.play('ui_click');
      }
    }
    if (app.settings.haptic && typeof navigator.vibrate === 'function') navigator.vibrate(12);
    this.refresh();
  }
}
