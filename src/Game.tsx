import { useEffect, useRef } from "react";
import Phaser from "phaser";
import { realms, type Question } from "./data";
import { towerSvg } from "./art";
type Props = {
  question: Question;
  reduced: boolean;
  paused: boolean;
  repaired: boolean;
  onNode: () => void;
  commandRef: React.MutableRefObject<((action: string) => void) | null>;
};
export default function Game({
  question,
  reduced,
  paused,
  repaired,
  onNode,
  commandRef,
}: Props) {
  const host = useRef<HTMLDivElement>(null),
    instance = useRef<Phaser.Game | null>(null),
    callback = useRef(onNode);
  callback.current = onNode;
  const pauseRef = useRef(paused);
  pauseRef.current = paused;
  useEffect(() => {
    const c = Phaser.Display.Color.HexStringToColor(
      realms[question.dimension].color,
    ).color;
    class World extends Phaser.Scene {
      player!: Phaser.Physics.Arcade.Sprite;
      buddy!: Phaser.GameObjects.Container;
      keys!: Phaser.Types.Input.Keyboard.CursorKeys;
      wasd!: Record<string, Phaser.Input.Keyboard.Key>;
      ring!: Phaser.GameObjects.Arc;
      touch = 0;
      goal = 0;
      shadow!: Phaser.GameObjects.Ellipse;
      preload() {
        this.load.svg("night", import.meta.env.BASE_URL + "night.svg");
        this.load.svg("robot", import.meta.env.BASE_URL + "robot.svg");
        this.load.svg(
          "tower",
          "data:image/svg+xml;base64," + btoa(towerSvg(question.dimension)),
        );
      }
      create() {
        this.add.image(800, 450, "night").setDisplaySize(1600, 900);
        this.add.image(900, 434, "tower").setDisplaySize(490, 708);
        const structures = this.add.graphics();
        structures.lineStyle(1, 0xbfc9c3, 0.36);
        structures.fillStyle(0x090e10, 0.95);
        for (const [x, y, w] of [
          [0, 719, 570],
          [700, 719, 900],
          [430, 657, 144],
          [590, 602, 154],
          [710, 657, 104],
        ]) {
          structures.fillRect(x, y, w, 20);
          structures.strokeRect(x, y, w, 20);
          for (let xx = x; xx < x + w - 25; xx += 35) {
            structures.lineBetween(xx, y, xx + 28, y + 20);
            structures.lineBetween(xx + 28, y, xx, y + 20);
          }
        }
        const ground = this.physics.add.staticGroup();
        for (const [x, y, w] of [
          [0, 720, 570],
          [700, 720, 900],
          [430, 658, 144],
          [590, 603, 154],
          [710, 658, 104],
        ]) {
          const obj = this.add.rectangle(x + w / 2, y + 10, w, 20, 0x000000, 0);
          ground.add(obj);
        }
        // Safety floor catches falls; failure never changes interest scores.
        const safety = this.add.rectangle(800, 840, 1600, 20, 0x000000, 0);
        ground.add(safety);
        this.player = this.physics.add
          .sprite(320, 665, "robot")
          .setDisplaySize(54, 68)
          .setCollideWorldBounds(true);
        (this.player.body as Phaser.Physics.Arcade.Body)
          .setSize(58, 95)
          .setOffset(18, 18);
        this.physics.add.collider(this.player, ground);
        this.buddy = this.add.container(371, 622, [
          this.add.circle(0, 0, 15, 0xbbc7c2).setStrokeStyle(1, 0xf4f6df),
          this.add.circle(0, 0, 10, 0x040707),
          this.add.circle(-4, 0, 2, 0xfff200),
          this.add.circle(4, 0, 2, 0xfff200),
        ]);
        this.shadow = this.add.ellipse(320, 718, 45, 8, 0x000000, 0.5);
        this.ring = this.add
          .circle(1120, 664, 31, 0x090d0e)
          .setStrokeStyle(2, c, 0.85)
          .setInteractive({ useHandCursor: true });
        this.ring.on("pointerdown", () => {
          if (!pauseRef.current) callback.current();
        });
        this.add.circle(1120, 664, 23).setStrokeStyle(1, c, 0.35);
        this.add.star(1120, 664, 4, 5, 15, 0xfff200, 0.9);
        this.add
          .text(1120, 611, "修 复 节 点", {
            fontFamily: "sans-serif",
            fontSize: "14px",
            color: "#dfe4d6",
          })
          .setOrigin(0.5);
        this.add
          .text(1120, 706, "E / 调查", { fontSize: "12px", color: "#a5b1a7" })
          .setOrigin(0.5);
        for (let i = 0; i < 25; i++) {
          const dot = this.add.circle(
            130 + ((i * 173) % 1400),
            180 + ((i * 97) % 430),
            i % 4 === 0 ? 2 : 1,
            c,
            0.15 + (i % 4) * 0.1,
          );
          if (!reduced)
            this.tweens.add({
              targets: dot,
              y: dot.y - 26,
              alpha: 0.05,
              duration: 2400 + i * 75,
              yoyo: true,
              repeat: -1,
            });
        }
        if (!reduced) {
          this.tweens.add({
            targets: this.buddy,
            y: 610,
            duration: 1900,
            yoyo: true,
            repeat: -1,
            ease: "Sine.InOut",
          });
          this.tweens.add({
            targets: this.ring,
            alpha: 0.5,
            duration: 1800,
            yoyo: true,
            repeat: -1,
          });
        }
        this.keys = this.input.keyboard!.createCursorKeys();
        this.wasd = this.input.keyboard!.addKeys("A,D,E") as typeof this.wasd;
        this.input.keyboard!.clearCaptures();
        this.input.keyboard!.on("keydown-E", () => {
          if (!pauseRef.current && Math.abs(this.player.x - 1120) < 130)
            callback.current();
        });
        this.input.on(
          "pointerdown",
          (
            p: Phaser.Input.Pointer,
            objects: Phaser.GameObjects.GameObject[],
          ) => {
            if (!objects.length && !pauseRef.current)
              this.goal = Phaser.Math.Clamp(p.x, 40, 1560);
          },
        );
        commandRef.current = (action) => {
          if (action === "left") this.touch = -1;
          else if (action === "right") this.touch = 1;
          else if (action === "stop") this.touch = 0;
          else if (action === "jump") this.jump();
          else if (action === "node") {
            this.player.setPosition(1050, 650);
            this.player.setVelocity(0);
            callback.current();
          } else if (action === "repair") {
            this.restore();
          } else if (action === "pause") {
            this.physics.pause();
            this.tweens.pauseAll();
          } else if (action === "resume") {
            this.physics.resume();
            if (!reduced) this.tweens.resumeAll();
          }
        };
        if (pauseRef.current) {
          this.physics.pause();
          this.tweens.pauseAll();
        }
      }
      jump() {
        if (
          !pauseRef.current &&
          (this.player.body as Phaser.Physics.Arcade.Body).blocked.down
        )
          this.player.setVelocityY(-370);
      }
      restore() {
        const g = this.add.graphics().lineStyle(4, c, 0.9);
        g.lineBetween(570, 728, 700, 728);
        const light = this.add.circle(1120, 664, 30).setStrokeStyle(3, c, 0.8);
        if (!reduced)
          this.tweens.add({
            targets: light,
            scale: 9,
            alpha: 0,
            duration: 1400,
            onComplete: () => light.destroy(),
          });
        else light.setRadius(55);
      }
      update() {
        if (!this.player || pauseRef.current) return;
        let v =
          this.keys.left.isDown || this.wasd.A.isDown || this.touch < 0
            ? -235
            : this.keys.right.isDown || this.wasd.D.isDown || this.touch > 0
              ? 235
              : 0;
        if (v) this.goal = 0;
        else if (this.goal) {
          const d = this.goal - this.player.x;
          if (Math.abs(d) > 5) v = Math.sign(d) * 235;
          else this.goal = 0;
        }
        this.player.setVelocityX(v);
        if (v) this.player.setFlipX(v < 0);
        if (
          Phaser.Input.Keyboard.JustDown(this.keys.space) ||
          Phaser.Input.Keyboard.JustDown(this.keys.up)
        )
          this.jump();
        if (this.player.y > 785) {
          this.player.setPosition(320, 665);
          this.player.setVelocity(0);
          this.goal = 0;
        }
        this.buddy.x = Phaser.Math.Linear(
          this.buddy.x,
          this.player.x + 55,
          0.05,
        );
        this.shadow.x = this.player.x;
      }
    }
    const timer = setTimeout(() => {
      instance.current = new Phaser.Game({
        type: Phaser.AUTO,
        parent: host.current!,
        width: 1600,
        height: 900,
        scene: World,
        backgroundColor: "#030606",
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
        physics: {
          default: "arcade",
          arcade: { gravity: { x: 0, y: 760 }, debug: false },
        },
        audio: { noAudio: true },
        banner: false,
      });
    }, 0);
    return () => {
      clearTimeout(timer);
      instance.current?.destroy(true);
      instance.current = null;
      commandRef.current = null;
    };
  }, [question.id, reduced]);
  useEffect(() => {
    commandRef.current?.(paused ? "pause" : "resume");
  }, [paused]);
  useEffect(() => {
    if (repaired) commandRef.current?.("repair");
  }, [repaired]);
  return (
    <div
      ref={host}
      className="game-world"
      role="img"
      aria-label="全屏职业世界，方向键移动，空格跳跃，靠近修复点按E；也可使用调查节点按钮。"
    />
  );
}
