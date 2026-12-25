# Сборник исходников казино (Слоты, Рулетка, Мульти-игры)

Папка собрана автоматически по запросу пользователя. Внутри проекты разделены по категориям.

## `01_Slots` — Слоты и математика
- `Z1000k-open-source-slots` — **12 готовых браузерных слотов** на TypeScript/PixiJS с графикой, звуком, таблицами выплат и RTP-симулятором (на базе математики `slotopol`).
- `Alena0490-SlotGame` — **Harlequin's Fortune** (React 19 + TypeScript + Vite), проработанный визуал, 10 линий, wild/scatter, 95.3% RTP (Monte Carlo).
- `Darkness-Slot-Game` — **DARKNESS**, один самодостаточный HTML-файл (без зависимостей), 5×4, 20 линий, множители до ×64, бонусное колесо, фриспины, риск-игра, 96.0% RTP.
- `marjan3-base-slot-game` — шаблон видео-слота на **TypeScript + PixiJS + Spine** (скелетная анимация) + **XState** (конечный автомат состояний игры).
- `MateuszSuder-PixiSlot` — анимированный слот на **PixiJS v5 + TypeScript** с фильтрами (blur и т.д.) и разделением расчёта спина и анимации.
- `pioncz-slot` — **Rapid Slot** (TypeScript + PixiJS + Vite), 5 барабанов с плавной анимацией (backout easing).
- `robindpw-Slotmachine_react` — слот на **React + TypeScript + Redux + GSAP** (PWA, 5×3, 9 линий, автоспин).
- `cookieMonsterDev-pixi-slot` — слот на **PixiJS + Node.js/Express** с механикой респина.
- `johakr-html5-slot-machine` — лёгкий слот на чистом JS + Web Animations API.
- `muonlineph-slotopol-server` — сервер слотов на **Go** со 174 математическими моделями (Novomatic, NetEnt, Igrosoft/AGT/Megajack/Playtech/Play'n GO/Aristocrat/Betsoft/CT/IGT).
- `atlantico-slot-games-casino` — шаблон казино-платформы на **Laravel 10 + Node.js + MySQL + Redis** (архивный/рекламный репозиторий с интерфейсом лобби).

## `02_Roulette` — Рулетки
- `ronpicard-roulette-royale` — **3D Европейская рулетка** на **React + Three.js + Web Audio**: лакированный деревянный барабан, физическая симуляция шарика, фишки, зум камеры, зрители, конфетти.
- `eknowles-roulette-ts` — **3D рулетка** на **TypeScript + Three.js + React Three Fiber**.
- `alexpryp-roulette_game_js` — **2D рулетка на PixiJS** с готовыми ассетами и TexturePacker-спрайтами.
- `NivBuskila-roulette` — full-stack европейская рулетка на **TypeScript + Phaser 3 + Express** (Provably Fair RNG, 199+ тестов).
- `andrzejlisek-Roulette` — **Roulette 3-in-1** на чистом HTML/JS + SVG (классическая европейская с треком, мини-рулетка на 12 чисел, рулетка на 100 чисел).
- `dozsolti-react-casino-roulette` — лёгкий React-компонент стола и колеса рулетки на чистом HTML/CSS/JS без canvas.

## `03_MultiGame_Casino` — Полноценные казино-платформы
- `NovaDrake76-KaniCasino` — крупное open-source веб-казино (React + TypeScript + Tailwind + Socket.IO + MongoDB): Crash, Coin Flip, Case Opening, Case Battles, Blackjack, Mines, Dice, Plinko, Slots, Upgrade, Roulette-компонент и Provably Fair.
- `acidvegas-acid-casino` — self-hosted казино на **Python (Flask)**: Blackjack, Texas Hold'em Poker, European Roulette, Slots и Arcade.
- `GizzZmo-Cassanova` — современная full-stack казино-платформа на **Next.js 15 + React 19** (лобби, KYC, 2FA, кошелёк, промо, избранное).
- `YAlorenzo-games` — приложение с двумя играми (**Рулетка + Слоты**) на **React + TypeScript + PixiJS + GSAP + Redux**.
