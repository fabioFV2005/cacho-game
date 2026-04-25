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
    const txt = this.add
      .text(width / 2, height * 0.65, "JUGAR", {
        fontSize: "40px",
        fill: "#000",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    btn.on("pointerdown", () => this.scene.start("GameScene"));
  }
}

class GameScene extends Phaser.Scene {
  constructor() {
    super("GameScene");
  }

  create() {
    const { width, height } = this.scale;
    this.valoresDados = [0, 0, 0, 0, 0];
    this.elementosDados = [null, null, null, null, null];
    this.puntajesAnotados = {};
    this.dadosSeleccionados = [];
    this.lanzamientosRealizados = 0;

    this.audioContext = new (
      window.AudioContext || window.webkitAudioContext
    )();

    this.add
      .text(width / 2, 40, "CACHO ALALAY", {
        fontSize: "36px",
        fill: "#ffd700",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.txtMensajes = this.add.text(20, 80, "Tira los dados", {
      fontSize: "20px",
      fill: "#fff",
    });

    this.txtTotal = this.add
      .text(width - 20, 80, "TOTAL: 0", {
        fontSize: "28px",
        fill: "#ffd700",
        fontStyle: "bold",
      })
      .setOrigin(1, 0);

    this.btnLanzar = this.add
      .rectangle(width * 0.35, height - 70, 180, 60, 0xffd700)
      .setInteractive();
    this.add
      .text(width * 0.35, height - 70, "LANZAR", {
        fontSize: "24px",
        fill: "#000",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.btnVolteo = this.add
      .rectangle(width * 0.65, height - 70, 180, 60, 0x3498db)
      .setInteractive()
      .setAlpha(0.3);
    this.add
      .text(width * 0.65, height - 70, "VOLTEO", {
        fontSize: "24px",
        fill: "#fff",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.btnLanzar.on("pointerdown", () => this.lanzarDados());
    this.btnVolteo.on("pointerdown", () => this.ejecutarVolteo());

    this.crearTablero();
  }

  playDiceSound() {
    try {
      const audioContext = this.audioContext;
      const bufferSize = audioContext.sampleRate * 0.3;
      const buffer = audioContext.createBuffer(
        1,
        bufferSize,
        audioContext.sampleRate,
      );
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize / 4));
      }
      const source = audioContext.createBufferSource();
      source.buffer = buffer;
      const gainNode = audioContext.createGain();
      gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(
        0.01,
        audioContext.currentTime + 0.3,
      );
      source.connect(gainNode);
      gainNode.connect(audioContext.destination);
      source.start();
    } catch (e) {}
  }

  lanzarDados() {
    if (this.lanzamientosRealizados >= 3) return;
    const { width, height } = this.scale;
    this.lanzamientosRealizados++;

    for (let i = 0; i < 5; i++) {
      if (!this.dadosSeleccionados.includes(i)) {
        if (this.elementosDados[i]) {
          this.elementosDados[i].rect.destroy();
          this.elementosDados[i].txt.destroy();
        }
        const valor = Phaser.Math.Between(1, 6);
        this.valoresDados[i] = valor;
        const x = width * 0.18 + (i % 2) * 120;
        const y = height * 0.3 + Math.floor(i / 2) * 120;
        this.crearVisualDado(x, y, valor, i);
      }
    }
    this.limpiarSeleccionVisual();
    this.dadosSeleccionados = [];
    this.actualizarMensajes();
    this.playDiceSound();
  }

  actualizarMensajes() {
    if (this.lanzamientosRealizados === 1)
      this.txtMensajes.setText("T1: Selecciona para mantener");
    else if (this.lanzamientosRealizados === 2) {
      this.btnVolteo.setAlpha(1);
      this.txtMensajes.setText("T2: ¡Puedes VOLTEAR!");
    } else {
      this.btnVolteo.setAlpha(0.3);
      this.txtMensajes.setText("T3: Último tiro. ¡Anota!");
    }
  }

  crearVisualDado(x, y, valor, indice) {
    let rect = this.add
      .rectangle(x, y, 90, 90, 0xffffff)
      .setStrokeStyle(4, 0x000000)
      .setInteractive();
    let txt = this.add
      .text(x, y, valor, { fontSize: "48px", fill: "#000", fontStyle: "bold" })
      .setOrigin(0.5);
    rect.on("pointerdown", () => {
      if (this.lanzamientosRealizados >= 3) return;
      if (this.dadosSeleccionados.includes(indice)) {
        this.dadosSeleccionados = this.dadosSeleccionados.filter(
          (id) => id !== indice,
        );
        rect.setStrokeStyle(4, 0x000000);
      } else {
        this.dadosSeleccionados.push(indice);
        rect.setStrokeStyle(6, 0x3498db);
      }
    });
    this.elementosDados[indice] = { rect, txt };
  }

  ejecutarVolteo() {
    if (
      this.lanzamientosRealizados !== 2 ||
      this.dadosSeleccionados.length === 0
    )
      return;
    this.dadosSeleccionados.forEach((idx) => {
      this.valoresDados[idx] = 7 - this.valoresDados[idx];
      this.elementosDados[idx].txt.setText(this.valoresDados[idx]);
    });
    this.btnVolteo.setAlpha(0.3);
    this.dadosSeleccionados = [];
    this.limpiarSeleccionVisual();
  }

  crearTablero() {
    const { width, height } = this.scale;
    const config = [
      { n: "BALAS", id: 1, x: 0, y: 0 },
      { n: "ESCALA", id: "esc", x: 1, y: 0 },
      { n: "TONTOS", id: 2, x: 2, y: 0 },
      { n: "TRENES", id: 3, x: 0, y: 1 },
      { n: "FULL", id: "full", x: 1, y: 1 },
      { n: "CUADRAS", id: 4, x: 2, y: 1 },
      { n: "QUINAS", id: 5, x: 0, y: 2 },
      { n: "POKER", id: "poker", x: 1, y: 2 },
      { n: "SENAS", id: 6, x: 2, y: 2 },
      // Nuevas casillas: Las 2 Grandes
      { n: "GRANDE 1", id: "g1", x: 0.5, y: 3 },
      { n: "GRANDE 2", id: "g2", x: 1.5, y: 3 },
    ];

    config.forEach((c) => {
      const px = width * 0.55 + c.x * 120;
      const py = height * 0.25 + c.y * 115;

      const celda = this.add
        .rectangle(px, py, 110, 95, 0x0d5c1a)
        .setStrokeStyle(2, 0xffffff)
        .setInteractive();

      this.add
        .text(px, py - 30, c.n, {
          fontSize: "14px",
          fill: "#ffd700",
          fontStyle: "bold",
        })
        .setOrigin(0.5);

      const txtP = this.add
        .text(px, py + 10, "-", {
          fontSize: "38px",
          fill: "#fff",
          fontStyle: "bold",
        })
        .setOrigin(0.5);

      celda.on("pointerdown", () => {
        if (
          this.lanzamientosRealizados === 0 ||
          this.puntajesAnotados[c.id] !== undefined
        )
          return;
        const pts = this.calcularPuntos(c.id);
        this.puntajesAnotados[c.id] = pts;
        txtP.setText(pts === 0 ? "X" : pts).setFill("#ffd700");
        this.actualizarTotal();
        this.finalizarTurno();
      });
    });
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
      return s === "12345" || s === "23456" || s === "13456" ? 20 : 0;
    }
    if (id === "full" && v.includes(3) && v.includes(2)) return 30;
    if (id === "poker" && (v.includes(4) || v.includes(5))) return 40;

    // Lógica para Grandes (5 iguales)
    if (id === "g1" || id === "g2") {
      return v.includes(5) ? 50 : 0;
    }
    return 0;
  }

  actualizarTotal() {
    const total = Object.values(this.puntajesAnotados).reduce(
      (a, b) => a + b,
      0,
    );
    this.txtTotal.setText(`TOTAL: ${total}`);
  }

  finalizarTurno() {
    this.elementosDados.forEach((e) => {
      if (e) {
        e.rect.destroy();
        e.txt.destroy();
      }
    });
    this.elementosDados = [null, null, null, null, null];
    this.lanzamientosRealizados = 0;
    this.dadosSeleccionados = [];
    if (Object.keys(this.puntajesAnotados).length === 11) this.mostrarFinal();
  }

  mostrarFinal() {
    const { width, height } = this.scale;
    const total = Object.values(this.puntajesAnotados).reduce(
      (a, b) => a + b,
      0,
    );
    this.add
      .rectangle(width / 2, height / 2, width, height, 0x000, 0.8)
      .setDepth(10);
    this.add
      .text(width / 2, height / 2, `¡JUEGO TERMINADO!\nTOTAL: ${total}`, {
        fontSize: "50px",
        fill: "#ffd700",
        align: "center",
        fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setDepth(11);

    const restartBtn = this.add
      .rectangle(width / 2, height / 2 + 150, 200, 60, 0xffd700)
      .setInteractive()
      .setDepth(11);
    this.add
      .text(width / 2, height / 2 + 150, "REINICIAR", {
        fontSize: "24px",
        fill: "#000",
      })
      .setOrigin(0.5)
      .setDepth(11);
    restartBtn.on("pointerdown", () => this.scene.restart());
  }

  limpiarSeleccionVisual() {
    this.elementosDados.forEach((e) => {
      if (e) e.rect.setStrokeStyle(4, 0x000000);
    });
  }
}

const config = {
  type: Phaser.AUTO,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 1000,
    height: 800,
  },
  backgroundColor: "#1a472a",
  scene: [MenuScene, GameScene],
};

new Phaser.Game(config);
