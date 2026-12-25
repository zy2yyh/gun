# gun

**[English](./README.md) | 简体中文**

**HELIOS HYDROELECTRIC FACILITY · SECTOR 07 · EST. 1986**

原创雨夜高山水电站潜入撤离第一人称射击游戏。基于 **Three.js + WebGL 2 + 原生 ES Modules** 从零构建，**100% 程序化生成所有三维场景、材质纹理、第一人称枪械/战术手臂、人形敌兵与空间音频**，零外部模型/贴图/音频依赖，内置 **中/英双语自动识别与热切换**，最终打包为 **~1.5 MB 独立离线单文件 `dist/gun.html`**。

[![Build & Deploy Pages](https://github.com/zy2yyh/gun/actions/workflows/deploy.yml/badge.svg)](https://github.com/zy2yyh/gun/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-EAB547.svg)](./LICENSE)
![Zero External Assets](https://img.shields.io/badge/Assets-100%25%20Procedural-69B695.svg)
![Single File](https://img.shields.io/badge/Standalone-1.52%20MB%20HTML-3B82F6.svg)

**[在线直接试玩（GitHub Pages）](https://zy2yyh.github.io/gun/?lang=zh)** · **[Play in English](https://zy2yyh.github.io/gun/?lang=en)** · **[下载单文件离线版 `gun.html`（Releases）](https://github.com/zy2yyh/gun/releases/latest)**

---

![gun 主界面：雨夜赫利俄斯水电站全景](docs/screenshots/hero_title.webp)

## 实机画面展示（100% 程序化生成 · WebGL 2 实机截取）

| 南侧入口广场（雨夜积水反射与高山群峰） | 中央控制室（SCADA 监控台、1986 剖面蓝图与消防立管） |
| :---: | :---: |
| ![南侧入口广场](docs/screenshots/plaza_clean.webp) | ![中央控制室](docs/screenshots/control_room.webp) |

| 坝顶 40T 门式启闭机与 1986 铸铜竣工铭牌 | 第一人称 M-01A 战术步枪与武器检视微距 |
| :---: | :---: |
| ![坝顶全景](docs/screenshots/dam_crest.webp) | ![M-01A 步枪检视](docs/screenshots/rifle_inspect.webp) |

| 中庭湿滑地面实时反射与战术守卫 | — |
| :---: | --- |
| ![中庭战术守卫](docs/screenshots/courtyard_enemy.webp) | **全场景零外部资产**：<br>- 所有 PBR 材质（老化混凝土、锈蚀钢铁、防滑格栅、水渍油污、仪表刻度、工程蓝图与双语工业标牌）均为 Canvas 程序化合成。<br>- 硬表面倒角建模 + 局部积水平面反射 + ACES Filmic 色调映射 + Bloom / 多层体积雾。<br>- 桌面 `1920×1080` 中画质实测稳锁 **`60 FPS`**，Spawn Draw Calls **`345`**，自动化测试全绿。 |

---

## 核心特性

- **100% 程序化与单文件交付**：不依赖任何外部 GLB、PNG、HDR、字体或音频文件；通过 Vite IIFE 内联构建生成单个 `dist/gun.html`（`~1.52 MB`），断网双击即可在现代浏览器中离线运行。
- **内置中/英双语国际化（UI + 3D 场景标牌联动）**：根据浏览器语言自动匹配简体中文或 English，支持主菜单顶栏、设置面板一键无刷新热切换（或 `?lang=en` / `?lang=zh`），同步覆盖全部 2D UI/任务/字幕以及全场 **20 块 3D 导视与动态状态灯箱、控制室主接线模拟屏/巡检白板、开关柜维修便签与墙面喷字**。
- **雨夜实时光影与动态世界**：
  - 实时局部平面积水反射、ACES Filmic 色调映射、可控泛光、多层高山空气透视雾、雨滴沿窗下滑、闪电照亮远山、屋檐滴水、蒸汽排气、旋转风机、摇曳电缆与水面涟漪。
  - 完整构建虚构工业世界观 **HELIOS HYDROELECTRIC FACILITY（赫利俄斯水电站 · SECTOR 07 · 海拔 1,472m）**，包含环境叙事细节与可破坏/可交互物体（玻璃破碎、灯泡/显示器击毁、不同材质弹着火花/灰尘/水花反馈）。
- **第一人称 M-01A 战术步枪与完整手臂**：
  - 完整第一人称战术手套与手臂、握持/奔跑收枪/靠墙自动收枪/急停惯性/呼吸微摆、全息瞄准镜（ADS 平滑过渡）、战术换弹与空仓换弹区分、弹壳抛射、枪口瞬时照明、战术手电（`T`）与双视角武器检视（`V`）。
- **模块化敌兵 AI 与物理系统**：
  - 固定 60Hz 时间步、胶囊体碰撞、隐藏楼梯斜坡、低顶防强行站起；分段命中盒（头/躯干/四肢伤害区分）、命中弹孔与受击反馈、巡逻/警戒/搜寻/交火状态机。
- **Web Audio 程序化空间音频**：
  - 全合成枪声、室内外混响/低通遮挡、金属/混凝土/积水差异脚步声、弹壳落地声、变压器低频电流声、水泵机械运转声、暴雨雷声与断电衰减。
- **克制的现代战术 UI**：
  - 统一深石墨灰 `#10151B` + 工业琥珀 `#EAB547` 视觉体系、等宽数字、距离缩放与遮挡区分的目标标记，支持 `?clean=1` 零 HUD 纯净截图模式。

---

## 任务闭环

1. **山脚检修隧道出发**：前方直面中央控制室，东西两侧分别通往 **A 区（115kV 露天变压器场）** 与 **B 区（排水泵房）**，可经西侧高架栈桥或东侧低位排水渠推进。
2. **任意顺序切断两路供电**：靠近 A/B 区主供电开关柜，准星对准且无遮挡时**长按 `E` 1.5 秒**切断供电；两区之间可通过低顶维修廊道迂回穿行。
3. **突入中央控制室取走橙色记录器**：两路供电切断后应急防爆门联锁解除，进入控制室按 `E` 取得主控台上的橙色数据记录器并触发全场警报。
4. **登上坝顶乘缆车撤离**：经西侧楼梯或东侧坡道登上坝顶，进入缆车车厢按 `E` 启动绞盘并坚守 **8 秒**完成撤离。

---

## 操作说明

| 按键 / 输入 | 功能 |
| --- | --- |
| `W / A / S / D` | 移动（步行 / 冲刺 / 蹲行） |
| 鼠标 | 环视与瞄准（进入游戏后点击画面锁定鼠标） |
| 按住 `Shift` | 冲刺（开火自动退出冲刺） |
| `C` | 切换蹲姿（低顶管道区防强行站起） |
| `Space` | 跳跃 |
| 鼠标左键 / 右键 | 连射（600 RPM）/ 全息开镜（ADS，散布减半） |
| `R` | 换弹（区分非空仓战术换弹与空仓拉栓换弹） |
| `E` | 长按切断供电 / 单按拿取记录器、启动缆车绞盘 |
| `T` | 开关枪挂战术手电 |
| `V` | 检视 M-01A 步枪细节 |
| `H` | 切换隐藏/显示游戏 HUD |
| `Esc` | 暂停并释放鼠标（支持语言/画质/灵敏度/音量设置与一键重开） |

> **小技巧**：浏览器地址栏附加 `?clean=1` 可隐藏全部 HUD 进入电影级纯净画面模式；附加 `?lang=en` / `?lang=zh` 可指定初始语言。

---

## 本地开发与构建

环境要求：Node.js `>= 20`（推荐 `22`）。

```bash
# 1. 安装依赖
npm install

# 2. 启动本地开发服务器（Vite）
npm run dev

# 3. 构建独立单文件离线 HTML（输出 dist/gun.html）
npm run build

# 4. 运行全部自动化测试（物理、逻辑、i18n、预算与回归测试）
npm test
```

构建完成后，直接双击打开 `dist/gun.html` 即可在浏览器中完全离线游玩（推荐 Chrome / Edge）。

---

## 模块架构

```text
src/
├── main.js                       # 入口与 WebGL 2 启动引导
├── i18n/i18n.js                  # 零依赖中英双语词典、自动探测与实时切换
├── config/gameConfig.js          # 全部数值、物理与渲染默认配置
├── core/
│   ├── loop.js                   # 固定 60Hz 逻辑时间步主循环
│   └── input.js                  # Pointer Lock 与失焦安全暂停
├── game/gameEngine.js            # 主引擎编排、战斗循环、可破坏物与状态机联动
├── level/
│   ├── levelData.js              # 136×108m、12m 高差关卡碰撞与区域蓝图
│   ├── levelBuilder.js           # 建筑场景组装、光照与静态几何合批调度
│   ├── levelProps.js             # 全场工业设备、变电站、泵房、控制室与坝顶装置
│   ├── storyProps.js             # 环境叙事道具（记录器、办公桌物品、维修痕迹等）
│   ├── livingWorld.js            # 动态世界（缆车、雨滴玻璃、蒸汽、风机、电缆等）
│   ├── mountainTerrain.js        # 程序化高山地形与多样化针叶林
│   ├── bevelGeo.js               # 硬表面倒角几何工具
│   └── staticBatcher.js          # 同材质静态合批与 Draw Call 优化器
├── physics/collision.js          # 胶囊体/AABB/隐藏斜坡/低顶检测与材质射线检测
├── player/playerController.js    # 第一人称移动、惯性与受击反馈
├── weapon/weaponSystem.js        # 弹道、弹药守恒、战术/空仓换弹、后坐力与散布
├── enemy/
│   ├── enemyLogic.js             # 敌兵 AI 状态机与头/躯/肢分段命中盒
│   └── enemyView.js              # 程序化分段人形、战术装备、受击反馈与动画
├── mission/missionSystem.js      # 独立任务状态机与双顺序供电联锁
├── render/
│   ├── renderer.js               # WebGL 2 渲染器、动态分辨率与性能统计
│   ├── postProcess.js            # ACES 色调映射、泛光、暗角与后期管线
│   ├── planarReflection.js       # 地面积水局部实时平面反射
│   ├── proceduralTextures.js     # 全程序化 Canvas PBR 纹理、老化层与标牌图集
│   ├── weaponViewmodel.js        # 第一人称战术手臂与 M-01A 步枪精细模型/动画
│   └── weatherFx.js              # 暴雨、闪电、水花、弹痕与粒子特效
├── audio/audioSystem.js          # Web Audio API 全程序化空间音频与混响
├── ui/hud.js                     # 克制战术 HUD、菜单、设置、语言切换与 3D 目标标记
└── styles/main.css               # 统一工业视觉规范样式表
scripts/
└── build-singlefile.mjs          # Vite IIFE 单文件内联打包脚本
tests/                            # 自动化无头逻辑、物理、i18n、预算与商业认证测试
```

原始中文需求与设计规范文档见 [`gun.md`](./gun.md)。

---

## 许可声明

- 本项目原创代码与程序化资产采用 **[MIT License](./LICENSE)** 开源。
- 第三方依赖许可（Three.js、Vite）详见 [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md)。
