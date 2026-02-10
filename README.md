## Flappy Mini x Silly Bird
![Status](https://img.shields.io/badge/status-completed-success)
![Build](https://img.shields.io/badge/build-passing-brightgreen)
![Game](https://img.shields.io/badge/game-web_game-purple)
![Genre](https://img.shields.io/badge/genre-arcade-orange)
![JavaScript](https://img.shields.io/badge/code-JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Platform](https://img.shields.io/badge/platform-GitHub_Pages-black)

A small **Flappy Bird–inspired** browser game built with **HTML5 Canvas**, **CSS3**, and **vanilla JavaScript**, featuring an extra fun and experimental **Silly Bird** mode.  
This project is created **for learning and educational purposes only**.

---

### Project Structure
- `index.html`: Main HTML file containing the canvas and control buttons (Start, Mode, Mute).
- `style.css`: Handles the visual styling (layout, colors, buttons, etc.).
- `game.js`: Game logic (physics, scoring, controls, collision detection, and mode switching).

---

### Game Modes
- **Classic Mode**
  - Bird control similar to the original Flappy Bird.
  - Controls: Click / Touch / **Space** to flap, **R** to restart.

- **Silly Bird Mode**
  - The bird jumps automatically in a “silly” way (random but always within the screen).
  - When the bird gets too low, it auto-flaps to avoid the ground; when too high, it stops flapping to fall down.
  - The player **does not control the bird**. Instead, use the **Up / Down arrow keys** to move the pipes and keep the bird alive as long as possible.
  - Click the **Mode: ...** button to switch between Classic and Silly Bird modes.

---

### How to Run
1. Open `index.html` directly in a web browser (Chrome, Edge, Firefox, etc.).
2. Click **Start** to begin the game and choose a mode using the **Mode: ...** button.
3. Refer to the **Game Modes** section above for the controls of each mode.

---

### Technologies Used
- HTML5 (Canvas API)
- CSS3
- JavaScript (ES6+)

---

### Disclaimer
This project is **inspired by Flappy Bird** and is intended **solely for educational and non-commercial purposes**.  
All code is original, and no official Flappy Bird assets or trademarks are used.
