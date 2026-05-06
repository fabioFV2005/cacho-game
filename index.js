class MenuScene extends Phaser.Scene {
  constructor() {
    super("MenuScene");
  }
  create() {
    const { width, height } = this.scale;

    this.add
      .text(width / 2, height * 0.3, "CACHO ALALAY", {
        fontSize: "64px",
        fill: "#ffd700",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.45, "Gana Megas Jugando", {
        fontSize: "32px",
        fill: "#fff",
      })
      .setOrigin(0.5);

    const btn = this.add
      .rectangle(width / 2, height * 0.65, 250, 80, 0xffd700)
      .setInteractive();
    this.add
      .text(width / 2, height * 0.65, "JUGAR", {
        fontSize: "40px",
        fill: "#000",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    btn.on("pointerdown", () => this.scene.start("PlayerSetupScene"));
  }
}

// ─── Selección de cantidad de jugadores ──────────────────────────────────────
class PlayerSetupScene extends Phaser.Scene {
  constructor() {
    super("PlayerSetupScene");
  }
  create() {
    const { width, height } = this.scale;

    this.add
      .text(width / 2, height * 0.18, "CACHO ALALAY", {
        fontSize: "52px",
        fill: "#ffd700",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.36, "¿Cuántos jugadores?", {
        fontSize: "34px",
        fill: "#ffffff",
      })
      .setOrigin(0.5);

    const opciones = [1, 2, 3, 4, 5, 6];
    const btnW = 130, btnH = 90, gap = 20;
    const totalW = opciones.length * (btnW + gap) - gap;
    const startX = width / 2 - totalW / 2 + btnW / 2;

    opciones.forEach((n, i) => {
      const x = startX + i * (btnW + gap);
      const y = height * 0.6;

      const btn = this.add
        .rectangle(x, y, btnW, btnH, 0xffd700)
        .setInteractive();

      this.add
        .text(x, y - 10, `${n}`, {
          fontSize: "46px",
          fill: "#000",
          fontStyle: "bold",
        })
        .setOrigin(0.5);

      this.add
        .text(x, y + 30, n === 1 ? "jugador" : "jugadores", {
          fontSize: "13px",
          fill: "#333",
        })
        .setOrigin(0.5);

      btn.on("pointerover", () => btn.setFillStyle(0xffe566));
      btn.on("pointerout", () => btn.setFillStyle(0xffd700));
      btn.on("pointerdown", () =>
        this.scene.start("GameScene", { numJugadores: n })
      );
    });
  }
}

// ─── Escena principal de juego (1–6 jugadores, turno por turno) ──────────────
class GameScene extends Phaser.Scene {
  constructor() {
    super("GameScene");
  }

  init(data) {
    this.numJugadores = data && data.numJugadores ? data.numJugadores : 1;
  }

  create() {
    const { width, height } = this.scale;

    // ── Estado de turno ─────────────────────────────────────────────
    this.valoresDados = [0, 0, 0, 0, 0];
    this.elementosDados = [null, null, null, null, null];
    this.dadosSeleccionados = [];
    this.lanzamientosRealizados = 0;
    this.turnoActual = 0;

    // Un objeto de puntajes por jugador
    this.puntajes = Array.from({ length: this.numJugadores }, () => ({}));

    // UI por jugador
    this.celdasUI = [];   // celdasUI[j][id] = { celda, txtP }
    this.boardOverlays = [];   // overlay gris por jugador
    this.boardNameTexts = [];   // texto "JUGADOR N"
    this.txtTotales = [];   // texto total por jugador

    this.audioContext = new (window.AudioContext || window.webkitAudioContext)();

    // ── Constantes de layout ────────────────────────────────────────
    const HEADER_H = 70;
    const FOOTER_H = 75;
    const DICE_W = 200;           // zona izquierda: dados
    const BOARDS_X = DICE_W;
    const BOARDS_W = width - DICE_W;
    const BOARDS_H = height - HEADER_H - FOOTER_H;
    const BOARDS_Y = HEADER_H;
    this._L = { HEADER_H, FOOTER_H, DICE_W, BOARDS_X, BOARDS_W, BOARDS_H, BOARDS_Y };

    // ── Divisor vertical dados | tableros ───────────────────────────
    this.add.rectangle(DICE_W, HEADER_H + BOARDS_H / 2, 2, BOARDS_H, 0x3a6b3a);

    // ── Cabecera ────────────────────────────────────────────────────
    this.add
      .text(width / 2, 22, "CACHO ALALAY", {
        fontSize: "26px", fill: "#ffd700", fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.txtTurnoHeader = this.add
      .text(width / 2, 52, "", { fontSize: "16px", fill: "#ffffff" })
      .setOrigin(0.5);

    // ── Zona de dados: mensaje de estado ───────────────────────────
    this.txtMensajes = this.add.text(8, HEADER_H + 6, "Tira los dados", {
      fontSize: "14px", fill: "#aaffaa",
    });

    // ── Botones inferiores ──────────────────────────────────────────
    const btnY = height - FOOTER_H / 2;

    this.btnLanzar = this.add
      .rectangle(width * 0.25, btnY, 170, 55, 0xffd700)
      .setInteractive();
    this.add
      .text(width * 0.25, btnY, "LANZAR", {
        fontSize: "22px", fill: "#000", fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.btnVolteo = this.add
      .rectangle(width * 0.75, btnY, 170, 55, 0x3498db)
      .setInteractive()
      .setAlpha(0.3);
    this.add
      .text(width * 0.75, btnY, "VOLTEO", {
        fontSize: "22px", fill: "#fff", fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.btnLanzar.on("pointerdown", () => this.lanzarDados());
    this.btnVolteo.on("pointerdown", () => this.ejecutarVolteo());

    // ── Construir todos los tableros ────────────────────────────────
    this._crearTodosTableros();
    this._actualizarIndicadorTurno();
  }

  // ── Construcción de N tableros escalados ──────────────────────────
  _crearTodosTableros() {
    const { BOARDS_X, BOARDS_W, BOARDS_H, BOARDS_Y } = this._L;
    const N = this.numJugadores;
    const perBoardW = BOARDS_W / N;

    // Escalar para que el tablero (3 cols × 120px ≈ 360px) entre con margen
    const scaleF = Math.min(1.0, (perBoardW - 20) / 360);
    const colGap = 120 * scaleF;
    const rowGap = 115 * scaleF;
    const cellW = Math.max(45, 110 * scaleF);
    const cellH = Math.max(38, 95 * scaleF);
    const labelSz = Math.max(8, Math.floor(13 * scaleF));
    const valueSz = Math.max(12, Math.floor(34 * scaleF));
    const nameSz = Math.max(11, Math.floor(16 * scaleF));

    const cats = [
      { n: "BALAS", id: 1, col: 0, row: 0 },
      { n: "ESCALA", id: "esc", col: 1, row: 0 },
      { n: "TONTOS", id: 2, col: 2, row: 0 },
      { n: "TRENES", id: 3, col: 0, row: 1 },
      { n: "FULL", id: "full", col: 1, row: 1 },
      { n: "CUADRAS", id: 4, col: 2, row: 1 },
      { n: "QUINAS", id: 5, col: 0, row: 2 },
      { n: "POKER", id: "poker", col: 1, row: 2 },
      { n: "SENAS", id: 6, col: 2, row: 2 },
      { n: "GRANDE 1", id: "g1", col: 0.5, row: 3 },
      { n: "GRANDE 2", id: "g2", col: 1.5, row: 3 },
    ];

    for (let j = 0; j < N; j++) {
      this.celdasUI[j] = {};

      const boardLeft = BOARDS_X + perBoardW * j;
      const boardCenterX = boardLeft + perBoardW / 2;
      // col 1 (centro del tablero) se alinea con boardCenterX
      const boardBaseX = boardCenterX - colGap;
      const boardBaseY = BOARDS_Y + 44;

      // Divisor vertical entre tableros
      if (j > 0) {
        this.add.rectangle(boardLeft, BOARDS_Y + BOARDS_H / 2, 2, BOARDS_H, 0x3a6b3a);
      }

      // Nombre del jugador
      const nameText = this.add
        .text(boardCenterX, BOARDS_Y + 14, `JUGADOR ${j + 1}`, {
          fontSize: `${nameSz}px`, fill: "#ffd700", fontStyle: "bold",
        })
        .setOrigin(0.5);
      this.boardNameTexts.push(nameText);

      // Total acumulado
      const txtTotal = this.add
        .text(boardCenterX, BOARDS_Y + 30, "0 pts", {
          fontSize: `${Math.max(10, Math.floor(12 * scaleF))}px`,
          fill: "#cccccc",
        })
        .setOrigin(0.5);
      this.txtTotales.push(txtTotal);

      // Casillas de puntuación
      cats.forEach((c) => {
        const px = boardBaseX + c.col * colGap;
        const py = boardBaseY + c.row * rowGap;
        const stroke = Math.max(1, 1.5 * scaleF);

        const celda = this.add
          .rectangle(px, py, cellW, cellH, 0x0d5c1a)
          .setStrokeStyle(stroke, 0xffffff)
          .setInteractive();

        this.add
          .text(px, py - cellH * 0.3, c.n, {
            fontSize: `${labelSz}px`, fill: "#ffd700", fontStyle: "bold",
          })
          .setOrigin(0.5);

        const txtP = this.add
          .text(px, py + cellH * 0.1, "-", {
            fontSize: `${valueSz}px`, fill: "#ffffff", fontStyle: "bold",
          })
          .setOrigin(0.5);

        const jCap = j;
        celda.on("pointerdown", () => {
          if (jCap !== this.turnoActual) return;
          if (
            this.lanzamientosRealizados === 0 ||
            this.puntajes[jCap][c.id] !== undefined
          ) return;

          const pts = this.calcularPuntos(c.id);
          this.puntajes[jCap][c.id] = pts;
          txtP.setText(pts === 0 ? "X" : `${pts}`)
            .setFill(pts === 0 ? "#ff4444" : "#ffd700");
          celda.setFillStyle(0x0a2e0f).setStrokeStyle(stroke, 0x888888);
          celda.disableInteractive();
          this._actualizarTotalJugador(jCap);
          this._finalizarTurno();
        });

        this.celdasUI[j][c.id] = { celda, txtP };
      });

      // Overlay gris para tableros inactivos (depth 5).
      // setInteractive() bloquea eventos de puntero sobre tableros ajenos.
      const overlay = this.add
        .rectangle(
          boardLeft + perBoardW / 2,
          BOARDS_Y + BOARDS_H / 2,
          perBoardW - 2,
          BOARDS_H,
          0x000000
        )
        .setDepth(5);

      if (j === 0) {
        overlay.setAlpha(0);                         // jugador 0 empieza activo
      } else {
        overlay.setAlpha(0.55).setInteractive();     // resto: bloqueados
      }
      this.boardOverlays.push(overlay);
    }
  }

  // ── Indicador de turno y color de tableros ────────────────────────
  _actualizarIndicadorTurno() {
    const j = this.turnoActual;
    this.txtTurnoHeader.setText(
      `Turno de  JUGADOR ${j + 1}  ·  Tiro ${this.lanzamientosRealizados} / 3`
    );
    this.boardNameTexts.forEach((t, i) =>
      t.setFill(i === j ? "#ffd700" : "#666666")
    );
    this.boardOverlays.forEach((ov, i) => {
      if (i === j) {
        ov.setAlpha(0).disableInteractive();
      } else {
        ov.setAlpha(0.55).setInteractive();
      }
    });
  }

  _actualizarTotalJugador(j) {
    const total = Object.values(this.puntajes[j]).reduce((a, b) => a + b, 0);
    this.txtTotales[j].setText(`${total} pts`);
  }

  // ── Lanzamiento de dados ──────────────────────────────────────────
  lanzarDados() {
    if (this.lanzamientosRealizados >= 3) return;
    const { HEADER_H, DICE_W } = this._L;
    this.lanzamientosRealizados++;

    const sz = 70;
    const colSp = 85;
    const rowSp = 85;
    const cx = DICE_W / 2;
    const baseY = HEADER_H + 85;

    for (let i = 0; i < 5; i++) {
      if (!this.dadosSeleccionados.includes(i)) {
        if (this.elementosDados[i]) {
          this.elementosDados[i].rect.destroy();
          this.elementosDados[i].txt.destroy();
        }
        const valor = Phaser.Math.Between(1, 6);
        this.valoresDados[i] = valor;

        let x, y;
        if (i < 4) {
          x = cx - colSp / 2 + (i % 2) * colSp;
          y = baseY + Math.floor(i / 2) * rowSp;
        } else {
          x = cx;
          y = baseY + 2 * rowSp;
        }
        this._crearVisualDado(x, y, valor, i, sz);
      }
    }

    this.limpiarSeleccionVisual();
    this.dadosSeleccionados = [];
    this._actualizarMensajes();
    this._actualizarIndicadorTurno();
    this.playDiceSound();
  }

  _actualizarMensajes() {
    if (this.lanzamientosRealizados === 1) {
      this.txtMensajes.setText("T1: Selecciona para mantener");
    } else if (this.lanzamientosRealizados === 2) {
      this.btnVolteo.setAlpha(1);
      this.txtMensajes.setText("T2: ¡Puedes VOLTEAR!");
    } else {
      this.btnVolteo.setAlpha(0.3);
      this.txtMensajes.setText("T3: Último tiro. ¡Anota!");
    }
  }

  _crearVisualDado(x, y, valor, indice, sz) {
    const rect = this.add
      .rectangle(x, y, sz, sz, 0xffffff)
      .setStrokeStyle(3, 0x000000)
      .setInteractive();
    const txt = this.add
      .text(x, y, `${valor}`, {
        fontSize: `${Math.floor(sz * 0.55)}px`,
        fill: "#000",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    rect.on("pointerdown", () => {
      if (this.lanzamientosRealizados >= 3) return;
      if (this.dadosSeleccionados.includes(indice)) {
        this.dadosSeleccionados = this.dadosSeleccionados.filter(
          (id) => id !== indice
        );
        rect.setStrokeStyle(3, 0x000000);
      } else {
        this.dadosSeleccionados.push(indice);
        rect.setStrokeStyle(5, 0x3498db);
      }
    });
    this.elementosDados[indice] = { rect, txt };
  }

  ejecutarVolteo() {
    if (
      this.lanzamientosRealizados !== 2 ||
      this.dadosSeleccionados.length === 0
    ) return;
    this.dadosSeleccionados.forEach((idx) => {
      this.valoresDados[idx] = 7 - this.valoresDados[idx];
      this.elementosDados[idx].txt.setText(`${this.valoresDados[idx]}`);
    });
    this.btnVolteo.setAlpha(0.3);
    this.dadosSeleccionados = [];
    this.limpiarSeleccionVisual();
  }

  calcularPuntos(id) {
    const d = [...this.valoresDados].sort();
    if (typeof id === "number") return d.filter((v) => v === id).length * id;

    const counts = d.reduce((acc, v) => {
      acc[v] = (acc[v] || 0) + 1;
      return acc;
    }, {});
    const v = Object.values(counts);

    if (id === "esc") {
      const s = [...new Set(d)].join("");
      return s === "12345" || s === "23456" ? 20 : 0;
    }
    if (id === "full" && v.includes(3) && v.includes(2)) return 30;
    if (id === "poker" && (v.includes(4) || v.includes(5))) return 40;
    if (id === "g1" || id === "g2") return v.includes(5) ? 50 : 0;
    return 0;
  }

  // ── Fin de turno: rotar al siguiente jugador con casillas libres ──
  _finalizarTurno() {
    this.elementosDados.forEach((e) => {
      if (e) { e.rect.destroy(); e.txt.destroy(); }
    });
    this.elementosDados = [null, null, null, null, null];
    this.valoresDados = [0, 0, 0, 0, 0];
    this.lanzamientosRealizados = 0;
    this.dadosSeleccionados = [];
    this.btnVolteo.setAlpha(0.3);
    this.txtMensajes.setText("Tira los dados");

    // ¿Todos terminaron?
    const todosTerminados = this.puntajes.every(
      (p) => Object.keys(p).length === 11
    );
    if (todosTerminados) {
      this._mostrarFinal();
      return;
    }

    // Avanzar al siguiente jugador que aún tenga casillas libres
    do {
      this.turnoActual = (this.turnoActual + 1) % this.numJugadores;
    } while (Object.keys(this.puntajes[this.turnoActual]).length === 11);

    this._actualizarIndicadorTurno();
  }

  // ── Pantalla final con ranking ────────────────────────────────────
  _mostrarFinal() {
    const { width, height } = this.scale;

    const resultados = this.puntajes
      .map((p, i) => ({
        jugador: i + 1,
        total: Object.values(p).reduce((a, b) => a + b, 0),
      }))
      .sort((a, b) => b.total - a.total);

    this.add
      .rectangle(width / 2, height / 2, width, height, 0x000000, 0.88)
      .setDepth(10);

    this.add
      .text(width / 2, height * 0.1, "JUEGO TERMINADO", {
        fontSize: "44px", fill: "#ffd700", fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setDepth(11);

    const posLabels = ["1er", "2do", "3er", "4to", "5to", "6to"];
    resultados.forEach((r, i) => {
      const isWinner = i === 0;
      this.add
        .text(
          width / 2,
          height * 0.24 + i * 56,
          `${posLabels[i]}  JUGADOR ${r.jugador}:  ${r.total} pts`,
          {
            fontSize: isWinner ? "32px" : "24px",
            fill: isWinner ? "#ffd700" : "#ffffff",
            fontStyle: isWinner ? "bold" : "normal",
          }
        )
        .setOrigin(0.5)
        .setDepth(11);
    });

    const restartBtn = this.add
      .rectangle(width / 2, height * 0.88, 230, 60, 0xffd700)
      .setInteractive()
      .setDepth(11);
    this.add
      .text(width / 2, height * 0.88, "REINICIAR", {
        fontSize: "26px", fill: "#000", fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setDepth(11);

    restartBtn.on("pointerdown", () =>
      this.scene.start("PlayerSetupScene")
    );
  }

  limpiarSeleccionVisual() {
    this.elementosDados.forEach((e) => {
      if (e) e.rect.setStrokeStyle(3, 0x000000);
    });
  }

  playDiceSound() {
    try {
      const audioContext = this.audioContext;
      const bufferSize = audioContext.sampleRate * 0.3;
      const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize / 4));
      }
      const source = audioContext.createBufferSource();
      source.buffer = buffer;
      const gainNode = audioContext.createGain();
      gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
      source.connect(gainNode);
      gainNode.connect(audioContext.destination);
      source.start();
    } catch (e) { }
  }
}

// ─── Configuración Phaser ─────────────────────────────────────────────────────
const config = {
  type: Phaser.AUTO,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 1400,   // ancho ampliado para acomodar hasta 6 tableros
    height: 800,
  },
  backgroundColor: "#1a472a",
  scene: [MenuScene, PlayerSetupScene, GameScene],
};

new Phaser.Game(config);
